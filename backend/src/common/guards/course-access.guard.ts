import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import type { AuthUser } from '../decorators/current-user.decorator';
import type { Request } from 'express';

/**
 * Phải nằm SAU JwtAuthGuard. Resolve courseId từ:
 *  - param :courseId
 *  - hoặc param :lessonId / :id của lesson (lookup chapter.course)
 *  - hoặc body.courseId
 * ADMIN luôn pass.
 */
@Injectable()
export class CourseAccessGuard implements CanActivate {
  constructor(private readonly prisma: PrismaService) {}

  async canActivate(ctx: ExecutionContext): Promise<boolean> {
    const req = ctx.switchToHttp().getRequest<
      Request & {
        user?: AuthUser;
        params: Record<string, string>;
        body?: Record<string, unknown>;
      }
    >();
    const user = req.user;
    if (!user) throw new ForbiddenException();
    if (user.role === 'ADMIN') return true;

    const body = (req.body ?? {}) as Record<string, unknown>;
    const courseId = await this.resolveCourseId(req.params, body);
    if (!courseId) throw new ForbiddenException('Không xác định được course');

    const now = new Date();
    const access = await this.prisma.courseAccess.findFirst({
      where: {
        userId: user.id,
        courseId,
        OR: [{ expiresAt: null }, { expiresAt: { gt: now } }],
      },
      select: { id: true },
    });
    if (!access) throw new ForbiddenException('Bạn cần mua khóa học');
    return true;
  }

  private async resolveCourseId(
    params: Record<string, string>,
    body: Record<string, unknown> | undefined,
  ): Promise<string | null> {
    if (params.courseId) return params.courseId;
    if (body && typeof body.courseId === 'string') return body.courseId;

    const lessonId = params.lessonId ?? params.id;
    if (lessonId) {
      const lesson = await this.prisma.lesson.findUnique({
        where: { id: lessonId },
        select: { chapter: { select: { courseId: true } } },
      });
      return lesson?.chapter.courseId ?? null;
    }
    return null;
  }
}
