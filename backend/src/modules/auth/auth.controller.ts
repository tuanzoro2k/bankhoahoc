import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  NotFoundException,
  Param,
  Post,
  Req,
  Res,
  UseGuards,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { AuthGuard } from '@nestjs/passport';
import { Throttle } from '@nestjs/throttler';
import type { Request, Response } from 'express';
import { Public } from '../../common/decorators/public.decorator';
import {
  CurrentUser,
  type AuthUser,
} from '../../common/decorators/current-user.decorator';
import { RedisService } from '../../redis/redis.service';
import { AuthService } from './auth.service';
import { OtpService } from './otp.service';
import { RegisterDto } from './dto/register.dto';
import { ForgotPasswordDto, ResetPasswordDto } from './dto/forgot-password.dto';
import {
  LoginOtpDto,
  RegisterOtpDto,
  RequestOtpDto,
} from './dto/otp.dto';
import { normalizeVnPhone } from './utils/phone';

function readRefresh(req: Request): string | undefined {
  const cookies = (req as unknown as { cookies?: Record<string, string> })
    .cookies;
  const token = cookies?.refresh_token;
  return typeof token === 'string' ? token : undefined;
}

@Controller('auth')
export class AuthController {
  constructor(
    private readonly auth: AuthService,
    private readonly otp: OtpService,
    private readonly redis: RedisService,
    private readonly config: ConfigService,
  ) {}

  @Public()
  @Post('register')
  @HttpCode(HttpStatus.CREATED)
  @Throttle({ default: { ttl: 60_000, limit: 10 } })
  async register(
    @Body() dto: RegisterDto,
    @Res({ passthrough: true }) res: Response,
  ) {
    const user = await this.auth.register(dto);
    const pair = await this.auth.issueTokens(user.id, user.role);
    this.auth.setAuthCookies(res, pair);
    return { user };
  }

  @Public()
  @UseGuards(AuthGuard('local'))
  @Post('login')
  @HttpCode(HttpStatus.OK)
  @Throttle({ default: { ttl: 60_000, limit: 5 } })
  async login(
    @CurrentUser() user: AuthUser,
    @Res({ passthrough: true }) res: Response,
  ) {
    const pair = await this.auth.issueTokens(user.id, user.role);
    this.auth.setAuthCookies(res, pair);
    return { user };
  }

  @Public()
  @Post('refresh')
  @HttpCode(HttpStatus.OK)
  @Throttle({ default: { ttl: 60_000, limit: 30 } })
  async refresh(
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ) {
    const pair = await this.auth.refresh(readRefresh(req));
    this.auth.setAuthCookies(res, pair);
    return { ok: true };
  }

  @Public()
  @Post('logout')
  @HttpCode(HttpStatus.NO_CONTENT)
  async logout(@Req() req: Request, @Res({ passthrough: true }) res: Response) {
    await this.auth.logout(readRefresh(req));
    this.auth.clearAuthCookies(res);
  }

  @Public()
  @Post('forgot-password')
  @HttpCode(HttpStatus.OK)
  @Throttle({ default: { ttl: 60_000, limit: 5 } })
  async forgot(@Body() dto: ForgotPasswordDto) {
    return this.auth.forgotPassword(dto.email);
  }

  @Public()
  @Post('reset-password')
  @HttpCode(HttpStatus.OK)
  @Throttle({ default: { ttl: 60_000, limit: 5 } })
  async reset(@Body() dto: ResetPasswordDto) {
    await this.auth.resetPassword(dto.token, dto.password);
    return { ok: true };
  }

  // -------- OTP qua SĐT --------

  @Public()
  @Post('otp/request')
  @HttpCode(HttpStatus.OK)
  @Throttle({ default: { ttl: 60_000, limit: 5 } })
  async requestOtp(@Body() dto: RequestOtpDto) {
    return this.otp.requestOtp(dto.phone, dto.purpose);
  }

  @Public()
  @Post('otp/login')
  @HttpCode(HttpStatus.OK)
  @Throttle({ default: { ttl: 60_000, limit: 10 } })
  async loginOtp(
    @Body() dto: LoginOtpDto,
    @Res({ passthrough: true }) res: Response,
  ) {
    return this.auth.loginWithOtp(dto, res);
  }

  @Public()
  @Post('otp/register')
  @HttpCode(HttpStatus.CREATED)
  @Throttle({ default: { ttl: 60_000, limit: 5 } })
  async registerOtp(
    @Body() dto: RegisterOtpDto,
    @Res({ passthrough: true }) res: Response,
  ) {
    return this.auth.registerWithPhone(dto, res);
  }

  // Dev-only debug endpoint — đọc OTP message cuối cùng từ MockSmsProvider.
  // Trả 404 ở production để không leak.
  @Public()
  @Get('otp/debug/:phone')
  async otpDebug(@Param('phone') rawPhone: string) {
    if (this.config.get<string>('NODE_ENV') === 'production') {
      throw new NotFoundException();
    }
    const phone = normalizeVnPhone(rawPhone);
    if (!phone) throw new NotFoundException();
    const data = await this.redis.getJson<{
      message: string;
      sentAt: string;
    }>(`otp:debug:${phone}`);
    if (!data) throw new NotFoundException();
    return { phone, ...data };
  }
}
