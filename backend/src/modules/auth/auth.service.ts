import {
  Injectable,
  Logger,
  UnauthorizedException,
  ConflictException,
  BadRequestException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { createHash, randomBytes } from 'crypto';
import * as bcrypt from 'bcrypt';
import type { Response } from 'express';
import type { Role, User } from '@prisma/client';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import { RedisService } from '../../redis/redis.service';
import type { AuthUser } from '../../common/decorators/current-user.decorator';
import { RegisterDto } from './dto/register.dto';
import { LoginOtpDto, RegisterOtpDto } from './dto/otp.dto';
import { OtpService } from './otp.service';

const BCRYPT_COST = 12;
const ACCESS_COOKIE = 'access_token';
const REFRESH_COOKIE = 'refresh_token';
const RESET_TOKEN_TTL_SEC = 60 * 60; // 1h
const RESET_TOKEN_REDIS_PREFIX = 'reset:pw:';

interface TokenPair {
  accessToken: string;
  refreshToken: string;
  accessExpiresInSec: number;
  refreshExpiresInSec: number;
}

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);
  private readonly accessTtl: string;
  private readonly refreshTtl: string;

  constructor(
    private readonly prisma: PrismaService,
    private readonly redis: RedisService,
    private readonly jwt: JwtService,
    private readonly config: ConfigService,
    private readonly otp: OtpService,
  ) {
    this.accessTtl = this.config.get<string>('JWT_ACCESS_TTL', '15m');
    this.refreshTtl = this.config.get<string>('JWT_REFRESH_TTL', '7d');
  }

  async register(dto: RegisterDto): Promise<AuthUser> {
    const existing = await this.prisma.user.findUnique({
      where: { email: dto.email },
    });
    if (existing) throw new ConflictException('Email đã được sử dụng');

    const passwordHash = await bcrypt.hash(dto.password, BCRYPT_COST);
    const user = await this.prisma.user.create({
      data: {
        email: dto.email.toLowerCase(),
        passwordHash,
        fullName: dto.fullName,
      },
    });
    return { id: user.id, role: user.role };
  }

  async validateUser(
    email: string,
    password: string,
  ): Promise<AuthUser | null> {
    const user = await this.prisma.user.findUnique({
      where: { email: email.toLowerCase() },
    });
    if (!user) return null;
    if (!user.passwordHash) return null;
    const ok = await bcrypt.compare(password, user.passwordHash);
    if (!ok) return null;
    return { id: user.id, role: user.role };
  }

  async issueTokens(userId: string, role: Role): Promise<TokenPair> {
    const accessToken = await this.jwt.signAsync(
      { sub: userId, role },
      {
        secret: this.config.getOrThrow('JWT_SECRET'),
        expiresIn: this.accessTtl as unknown as number,
      },
    );

    const refreshToken = await this.jwt.signAsync(
      { sub: userId, role },
      {
        secret: this.config.getOrThrow('JWT_REFRESH_SECRET'),
        expiresIn: this.refreshTtl as unknown as number,
      },
    );

    const accessExpiresInSec = this.parseTtlSec(this.accessTtl);
    const refreshExpiresInSec = this.parseTtlSec(this.refreshTtl);

    const tokenHash = this.hashToken(refreshToken);
    await this.prisma.refreshToken.create({
      data: {
        userId,
        tokenHash,
        expiresAt: new Date(Date.now() + refreshExpiresInSec * 1000),
      },
    });

    return {
      accessToken,
      refreshToken,
      accessExpiresInSec,
      refreshExpiresInSec,
    };
  }

  async refresh(refreshJwt: string | undefined): Promise<TokenPair> {
    if (!refreshJwt) throw new UnauthorizedException('Thiếu refresh token');

    let payload: { sub: string; role: Role };
    try {
      payload = await this.jwt.verifyAsync(refreshJwt, {
        secret: this.config.getOrThrow('JWT_REFRESH_SECRET'),
      });
    } catch {
      throw new UnauthorizedException('Refresh token không hợp lệ');
    }

    const tokenHash = this.hashToken(refreshJwt);
    const stored = await this.prisma.refreshToken.findUnique({
      where: { tokenHash },
    });

    if (!stored) {
      // Token signature valid nhưng không có trong DB → có thể bị reuse sau khi đã revoke.
      // Phòng ngừa: revoke tất cả refresh tokens active của user (token theft).
      await this.prisma.refreshToken.updateMany({
        where: { userId: payload.sub, revokedAt: null },
        data: { revokedAt: new Date() },
      });
      throw new UnauthorizedException('Refresh token không hợp lệ');
    }

    if (stored.revokedAt || stored.expiresAt < new Date()) {
      await this.prisma.refreshToken.updateMany({
        where: { userId: stored.userId, revokedAt: null },
        data: { revokedAt: new Date() },
      });
      throw new UnauthorizedException(
        'Refresh token đã hết hạn hoặc bị thu hồi',
      );
    }

    await this.prisma.refreshToken.update({
      where: { id: stored.id },
      data: { revokedAt: new Date() },
    });

    return this.issueTokens(payload.sub, payload.role);
  }

  async logout(refreshJwt: string | undefined): Promise<void> {
    if (!refreshJwt) return;
    const tokenHash = this.hashToken(refreshJwt);
    await this.prisma.refreshToken.updateMany({
      where: { tokenHash, revokedAt: null },
      data: { revokedAt: new Date() },
    });
  }

  async forgotPassword(email: string): Promise<{ resetToken?: string }> {
    const user = await this.prisma.user.findUnique({
      where: { email: email.toLowerCase() },
    });
    // Luôn trả 200 để tránh user enumeration. Nếu user tồn tại → sinh token.
    if (!user) return {};

    const token = randomBytes(32).toString('hex');
    const key = `${RESET_TOKEN_REDIS_PREFIX}${this.hashToken(token)}`;
    await this.redis.getClient().setex(key, RESET_TOKEN_TTL_SEC, user.id);

    // TODO: gửi mail thật ở Sprint 4. Hiện tại return token trong dev để test.
    if (this.config.get<string>('NODE_ENV') !== 'production') {
      return { resetToken: token };
    }
    this.logger.log(`Issued reset token for user ${user.id}`);
    return {};
  }

  async resetPassword(token: string, newPassword: string): Promise<void> {
    const key = `${RESET_TOKEN_REDIS_PREFIX}${this.hashToken(token)}`;
    const client = this.redis.getClient();
    const userId = await client.get(key);
    if (!userId)
      throw new BadRequestException('Token không hợp lệ hoặc đã hết hạn');

    const passwordHash = await bcrypt.hash(newPassword, BCRYPT_COST);
    await this.prisma.user.update({
      where: { id: userId },
      data: { passwordHash },
    });
    await client.del(key);

    // Revoke all refresh tokens — đổi mật khẩu thì logout mọi nơi.
    await this.prisma.refreshToken.updateMany({
      where: { userId, revokedAt: null },
      data: { revokedAt: new Date() },
    });
  }

  async loginWithOtp(dto: LoginOtpDto, res: Response) {
    const phone = await this.otp.verifyOtp(dto.phone, dto.code, 'login');
    const user = await this.prisma.user.findUnique({ where: { phone } });
    if (!user) {
      throw new UnauthorizedException('Tài khoản không tồn tại');
    }
    const pair = await this.issueTokens(user.id, user.role);
    this.setAuthCookies(res, pair);
    return { user: this.toPublicUser(user) };
  }

  async registerWithPhone(dto: RegisterOtpDto, res: Response) {
    const phone = await this.otp.verifyOtp(dto.phone, dto.code, 'register');
    try {
      const user = await this.prisma.user.create({
        data: {
          phone,
          phoneVerified: true,
          fullName: dto.fullName,
        },
      });
      const pair = await this.issueTokens(user.id, user.role);
      this.setAuthCookies(res, pair);
      return { user: this.toPublicUser(user) };
    } catch (e) {
      // Tránh enumeration: SĐT đã tồn tại → trả lỗi chung như OTP sai.
      if (
        e instanceof Prisma.PrismaClientKnownRequestError &&
        e.code === 'P2002'
      ) {
        throw new BadRequestException('OTP không hợp lệ');
      }
      throw e;
    }
  }

  setAuthCookies(res: Response, pair: TokenPair): void {
    const isProd = this.config.get<string>('NODE_ENV') === 'production';
    res.cookie(ACCESS_COOKIE, pair.accessToken, {
      httpOnly: true,
      secure: isProd,
      sameSite: 'lax',
      maxAge: pair.accessExpiresInSec * 1000,
      path: '/',
    });
    res.cookie(REFRESH_COOKIE, pair.refreshToken, {
      httpOnly: true,
      secure: isProd,
      sameSite: 'lax',
      maxAge: pair.refreshExpiresInSec * 1000,
      // Path '/api/auth' để cookie chỉ gửi tới auth endpoints (giảm exposure).
      // Nginx forward /api/* → backend /api/* nên path này khớp khi đi qua reverse proxy.
      path: '/api/auth',
    });
  }

  clearAuthCookies(res: Response): void {
    res.clearCookie(ACCESS_COOKIE, { path: '/' });
    res.clearCookie(REFRESH_COOKIE, { path: '/api/auth' });
  }

  toPublicUser(user: User) {
    return {
      id: user.id,
      email: user.email,
      phone: user.phone,
      fullName: user.fullName,
      avatarUrl: user.avatarUrl,
      role: user.role,
      emailVerified: user.emailVerified,
      phoneVerified: user.phoneVerified,
      createdAt: user.createdAt,
    };
  }

  private hashToken(token: string): string {
    return createHash('sha256').update(token).digest('hex');
  }

  private parseTtlSec(ttl: string): number {
    const m = /^(\d+)([smhd])$/.exec(ttl);
    if (!m) return Number.parseInt(ttl, 10) || 0;
    const n = Number.parseInt(m[1], 10);
    const unit = m[2];
    const mult: Record<string, number> = { s: 1, m: 60, h: 3600, d: 86400 };
    return n * mult[unit];
  }
}
