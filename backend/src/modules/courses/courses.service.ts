import { Injectable, NotFoundException } from '@nestjs/common';
import type { Prisma } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import { RedisService } from '../../redis/redis.service';
import { ListCoursesDto } from './dto/list-courses.dto';
import { CreateCourseDto, UpdateCourseDto } from './dto/create-course.dto';

const LIST_TTL_SEC = 5 * 60;
const DETAIL_TTL_SEC = 10 * 60;
const LIST_PREFIX = 'cache:courses:list:';
const DETAIL_PREFIX = 'cache:course:';

@Injectable()
export class CoursesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly redis: RedisService,
  ) {}

  async list(dto: ListCoursesDto) {
    const take = dto.take ?? 12;
    const filterKey = JSON.stringify({
      c: dto.category ?? '',
      q: dto.q ?? '',
      cu: dto.cursor ?? '',
      t: take,
      f: dto.featured ?? '',
    });
    const cacheKey = `${LIST_PREFIX}${Buffer.from(filterKey).toString('base64url')}`;
    const cached = await this.redis.getJson<unknown>(cacheKey);
    if (cached) return cached;

    const where: Prisma.CourseWhereInput = { isPublished: true };
    if (dto.category) where.category = { slug: dto.category };
    if (dto.q) {
      where.OR = [
        { title: { contains: dto.q, mode: 'insensitive' } },
        { subtitle: { contains: dto.q, mode: 'insensitive' } },
      ];
    }

    const items = await this.prisma.course.findMany({
      where,
      take: take + 1,
      ...(dto.cursor ? { skip: 1, cursor: { id: dto.cursor } } : {}),
      orderBy: [{ publishedAt: 'desc' }, { id: 'desc' }],
      select: {
        id: true,
        slug: true,
        title: true,
        subtitle: true,
        thumbnailUrl: true,
        priceVnd: true,
        discountVnd: true,
        durationMin: true,
        level: true,
        publishedAt: true,
        category: { select: { id: true, slug: true, name: true } },
      },
    });

    const hasMore = items.length > take;
    const page = hasMore ? items.slice(0, take) : items;
    const result = {
      items: page,
      nextCursor: hasMore ? page[page.length - 1].id : null,
    };
    await this.redis.setJson(cacheKey, result, LIST_TTL_SEC);
    return result;
  }

  async getBySlug(slug: string) {
    const cacheKey = `${DETAIL_PREFIX}${slug}`;
    const cached = await this.redis.getJson<unknown>(cacheKey);
    if (cached) return cached;

    const course = await this.prisma.course.findFirst({
      where: { slug, isPublished: true },
      include: {
        category: true,
        chapters: {
          orderBy: { sortOrder: 'asc' },
          include: {
            lessons: {
              orderBy: { sortOrder: 'asc' },
              select: {
                id: true,
                slug: true,
                title: true,
                type: true,
                videoDurMin: true,
                isFreePreview: true,
                sortOrder: true,
              },
            },
          },
        },
      },
    });
    if (!course) throw new NotFoundException('Course không tồn tại');

    await this.redis.setJson(cacheKey, course, DETAIL_TTL_SEC);
    return course;
  }

  async invalidateCourse(slug: string): Promise<void> {
    await this.redis.del(`${DETAIL_PREFIX}${slug}`);
    await this.redis.delByPattern(`${LIST_PREFIX}*`);
  }

  // -------- ADMIN --------
  async adminCreate(dto: CreateCourseDto) {
    const course = await this.prisma.course.create({ data: dto });
    await this.invalidateCourse(course.slug);
    return course;
  }

  async adminUpdate(id: string, dto: UpdateCourseDto) {
    const existing = await this.prisma.course.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException();
    const course = await this.prisma.course.update({
      where: { id },
      data: dto,
    });
    await this.invalidateCourse(existing.slug);
    if (existing.slug !== course.slug) await this.invalidateCourse(course.slug);
    return course;
  }

  async adminDelete(id: string) {
    const existing = await this.prisma.course.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException();
    await this.prisma.course.delete({ where: { id } });
    await this.invalidateCourse(existing.slug);
    return { ok: true };
  }

  async adminPublish(id: string) {
    const existing = await this.prisma.course.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException();
    const course = await this.prisma.course.update({
      where: { id },
      data: {
        isPublished: !existing.isPublished,
        publishedAt: !existing.isPublished ? new Date() : existing.publishedAt,
      },
    });
    await this.invalidateCourse(course.slug);
    return course;
  }

  async adminList() {
    return this.prisma.course.findMany({
      orderBy: { createdAt: 'desc' },
      include: { category: { select: { id: true, name: true, slug: true } } },
    });
  }

  async adminGetById(id: string) {
    const course = await this.prisma.course.findUnique({
      where: { id },
      include: {
        category: { select: { id: true, name: true, slug: true } },
        chapters: {
          orderBy: { sortOrder: 'asc' },
          include: {
            lessons: {
              orderBy: { sortOrder: 'asc' },
              select: {
                id: true,
                chapterId: true,
                slug: true,
                title: true,
                type: true,
                videoKey: true,
                videoDurMin: true,
                attachmentUrl: true,
                isFreePreview: true,
                sortOrder: true,
              },
            },
          },
        },
      },
    });
    if (!course) throw new NotFoundException();
    return course;
  }
}
