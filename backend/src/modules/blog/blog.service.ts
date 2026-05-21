import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import { RedisService } from '../../redis/redis.service';
import {
  CreateBlogPostDto,
  UpdateBlogPostDto,
} from './dto/create-blog-post.dto';
import { ListBlogPostsDto } from './dto/list-blog-posts.dto';

const LIST_TTL_SEC = 5 * 60;
const DETAIL_TTL_SEC = 10 * 60;
const LIST_PREFIX = 'cache:blog:list:';
const DETAIL_PREFIX = 'cache:blog:';

const CARD_SELECT = {
  id: true,
  slug: true,
  title: true,
  excerpt: true,
  coverUrl: true,
  publishedAt: true,
  createdAt: true,
  viewCount: true,
  category: { select: { id: true, slug: true, name: true } },
  author: { select: { id: true, fullName: true, avatarUrl: true } },
} satisfies Prisma.BlogPostSelect;

@Injectable()
export class BlogService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly redis: RedisService,
  ) {}

  async list(dto: ListBlogPostsDto) {
    const take = dto.take ?? 12;
    const filterKey = JSON.stringify({
      c: dto.category ?? '',
      q: dto.q ?? '',
      cu: dto.cursor ?? '',
      t: take,
    });
    const cacheKey = `${LIST_PREFIX}${Buffer.from(filterKey).toString(
      'base64url',
    )}`;
    const cached = await this.redis.getJson<unknown>(cacheKey);
    if (cached) return cached;

    const where: Prisma.BlogPostWhereInput = { isPublished: true };
    if (dto.category) where.category = { slug: dto.category };
    if (dto.q) {
      where.OR = [
        { title: { contains: dto.q, mode: 'insensitive' } },
        { excerpt: { contains: dto.q, mode: 'insensitive' } },
      ];
    }

    const items = await this.prisma.blogPost.findMany({
      where,
      take: take + 1,
      ...(dto.cursor ? { skip: 1, cursor: { id: dto.cursor } } : {}),
      orderBy: [{ publishedAt: 'desc' }, { id: 'desc' }],
      select: CARD_SELECT,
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
    if (cached) {
      // Tăng view không block — fire-and-forget
      void this.bumpView(slug);
      return cached;
    }

    const post = await this.prisma.blogPost.findFirst({
      where: { slug, isPublished: true },
      include: {
        category: { select: { id: true, slug: true, name: true } },
        author: { select: { id: true, fullName: true, avatarUrl: true } },
      },
    });
    if (!post) throw new NotFoundException('Bài viết không tồn tại');

    await this.redis.setJson(cacheKey, post, DETAIL_TTL_SEC);
    void this.bumpView(slug);
    return post;
  }

  private async bumpView(slug: string) {
    try {
      await this.prisma.blogPost.updateMany({
        where: { slug, isPublished: true },
        data: { viewCount: { increment: 1 } },
      });
    } catch {
      /* ignore */
    }
  }

  async invalidate(slug?: string) {
    if (slug) await this.redis.del(`${DETAIL_PREFIX}${slug}`);
    await this.redis.delByPattern(`${LIST_PREFIX}*`);
  }

  // -------- ADMIN --------

  async adminList() {
    return this.prisma.blogPost.findMany({
      orderBy: { createdAt: 'desc' },
      select: {
        ...CARD_SELECT,
        isPublished: true,
        updatedAt: true,
      },
    });
  }

  async adminGetById(id: string) {
    const post = await this.prisma.blogPost.findUnique({
      where: { id },
      include: {
        category: { select: { id: true, slug: true, name: true } },
        author: { select: { id: true, fullName: true } },
      },
    });
    if (!post) throw new NotFoundException('Bài viết không tồn tại');
    return post;
  }

  async adminCreate(dto: CreateBlogPostDto, authorId: string) {
    try {
      const post = await this.prisma.blogPost.create({
        data: {
          ...dto,
          authorId,
          publishedAt: dto.isPublished ? new Date() : null,
        },
      });
      await this.invalidate(post.slug);
      return post;
    } catch (e) {
      throw this.mapPrismaErr(e);
    }
  }

  async adminUpdate(id: string, dto: UpdateBlogPostDto) {
    const existing = await this.prisma.blogPost.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException();

    const willPublish = dto.isPublished === true && !existing.isPublished;
    try {
      const post = await this.prisma.blogPost.update({
        where: { id },
        data: {
          ...dto,
          publishedAt: willPublish
            ? new Date()
            : dto.isPublished === false
              ? null
              : existing.publishedAt,
        },
      });
      await this.invalidate(existing.slug);
      if (existing.slug !== post.slug) await this.invalidate(post.slug);
      return post;
    } catch (e) {
      throw this.mapPrismaErr(e);
    }
  }

  async adminDelete(id: string) {
    const existing = await this.prisma.blogPost.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException();
    await this.prisma.blogPost.delete({ where: { id } });
    await this.invalidate(existing.slug);
    return { ok: true };
  }

  async adminPublish(id: string) {
    const existing = await this.prisma.blogPost.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException();
    const post = await this.prisma.blogPost.update({
      where: { id },
      data: {
        isPublished: !existing.isPublished,
        publishedAt: !existing.isPublished
          ? new Date()
          : existing.publishedAt,
      },
    });
    await this.invalidate(post.slug);
    return post;
  }

  private mapPrismaErr(e: unknown): Error {
    if (
      e instanceof Prisma.PrismaClientKnownRequestError &&
      e.code === 'P2002'
    ) {
      return new BadRequestException('Slug đã được sử dụng');
    }
    return e as Error;
  }
}
