import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { RedisService } from '../../redis/redis.service';
import { CreateCategoryDto, UpdateCategoryDto } from './dto/category.dto';

const CACHE_KEY = 'cache:categories:all';
const CACHE_TTL_SEC = 60 * 60; // 1h

@Injectable()
export class CategoriesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly redis: RedisService,
  ) {}

  async list() {
    const cached = await this.redis.getJson<unknown[]>(CACHE_KEY);
    if (cached) return cached;

    const data = await this.prisma.category.findMany({
      orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
    });
    await this.redis.setJson(CACHE_KEY, data, CACHE_TTL_SEC);
    return data;
  }

  async invalidate(): Promise<void> {
    await this.redis.del(CACHE_KEY);
  }

  // -------- ADMIN --------
  async adminCreate(dto: CreateCategoryDto) {
    const cat = await this.prisma.category.create({ data: dto });
    await this.invalidate();
    return cat;
  }

  async adminUpdate(id: string, dto: UpdateCategoryDto) {
    const existing = await this.prisma.category.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException();
    const cat = await this.prisma.category.update({ where: { id }, data: dto });
    await this.invalidate();
    return cat;
  }

  async adminDelete(id: string) {
    const existing = await this.prisma.category.findUnique({
      where: { id },
      include: { _count: { select: { courses: true } } },
    });
    if (!existing) throw new NotFoundException();
    if (existing._count.courses > 0) {
      throw new NotFoundException(
        'Không thể xóa: category còn course liên kết',
      );
    }
    await this.prisma.category.delete({ where: { id } });
    await this.invalidate();
    return { ok: true };
  }
}
