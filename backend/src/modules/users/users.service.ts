import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import * as bcrypt from 'bcrypt';
import type { Prisma } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import { UpdateMeDto } from './dto/update-me.dto';
import { ChangePasswordDto } from './dto/change-password.dto';
import { AdminListUsersDto } from './dto/admin-list-users.dto';
import { AdminUpdateUserDto } from './dto/admin-update-user.dto';

const BCRYPT_COST = 12;

@Injectable()
export class UsersService {
  constructor(private readonly prisma: PrismaService) {}

  async getById(id: string) {
    const user = await this.prisma.user.findUnique({ where: { id } });
    if (!user) throw new NotFoundException('User không tồn tại');
    return user;
  }

  async updateMe(id: string, dto: UpdateMeDto) {
    return this.prisma.user.update({
      where: { id },
      data: { fullName: dto.fullName, avatarUrl: dto.avatarUrl },
    });
  }

  async changePassword(id: string, dto: ChangePasswordDto) {
    const user = await this.getById(id);
    if (!user.passwordHash) {
      throw new BadRequestException(
        'Tài khoản chưa đặt mật khẩu — vui lòng đặt mật khẩu mới qua chức năng đặt lại',
      );
    }
    const ok = await bcrypt.compare(dto.currentPassword, user.passwordHash);
    if (!ok) throw new BadRequestException('Mật khẩu hiện tại không đúng');

    const passwordHash = await bcrypt.hash(dto.newPassword, BCRYPT_COST);
    await this.prisma.user.update({ where: { id }, data: { passwordHash } });

    // Đổi mật khẩu → revoke all refresh tokens.
    await this.prisma.refreshToken.updateMany({
      where: { userId: id, revokedAt: null },
      data: { revokedAt: new Date() },
    });
  }

  // -------- ADMIN --------
  async adminList(dto: AdminListUsersDto) {
    const take = dto.take ?? 20;
    const where: Prisma.UserWhereInput = {};
    if (dto.role) where.role = dto.role;
    if (dto.q) {
      where.OR = [
        { email: { contains: dto.q, mode: 'insensitive' } },
        { fullName: { contains: dto.q, mode: 'insensitive' } },
      ];
    }

    const items = await this.prisma.user.findMany({
      where,
      take: take + 1,
      ...(dto.cursor ? { skip: 1, cursor: { id: dto.cursor } } : {}),
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
      select: {
        id: true,
        email: true,
        fullName: true,
        avatarUrl: true,
        role: true,
        emailVerified: true,
        createdAt: true,
      },
    });

    const hasMore = items.length > take;
    const page = hasMore ? items.slice(0, take) : items;
    return {
      items: page,
      nextCursor: hasMore ? page[page.length - 1].id : null,
    };
  }

  async adminGet(id: string) {
    const user = await this.prisma.user.findUnique({
      where: { id },
      select: {
        id: true,
        email: true,
        fullName: true,
        avatarUrl: true,
        role: true,
        emailVerified: true,
        createdAt: true,
        updatedAt: true,
      },
    });
    if (!user) throw new NotFoundException();
    return user;
  }

  async adminUpdate(id: string, dto: AdminUpdateUserDto, actorId: string) {
    const existing = await this.prisma.user.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException();

    // Bảo vệ: không cho admin tự hạ role của chính mình → tránh khóa luôn cả hệ.
    if (id === actorId && dto.role && dto.role !== existing.role) {
      throw new BadRequestException('Không thể tự đổi role của chính mình');
    }

    return this.prisma.user.update({
      where: { id },
      data: dto,
      select: {
        id: true,
        email: true,
        fullName: true,
        role: true,
        emailVerified: true,
        updatedAt: true,
      },
    });
  }

  async adminDelete(id: string, actorId: string) {
    if (id === actorId)
      throw new BadRequestException('Không thể xóa chính mình');
    const existing = await this.prisma.user.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException();
    await this.prisma.user.delete({ where: { id } });
    return { ok: true };
  }
}
