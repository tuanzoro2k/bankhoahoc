import {
  CallHandler,
  ExecutionContext,
  Injectable,
  Logger,
  NestInterceptor,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { Request, Response } from 'express';
import { Prisma } from '@prisma/client';
import { Observable, tap } from 'rxjs';
import { PrismaService } from '../../prisma/prisma.service';
import { IS_PUBLIC_KEY } from '../decorators/public.decorator';
import { ROLES_KEY } from '../decorators/roles.decorator';
import type { AuthUser } from '../decorators/current-user.decorator';

const WRITE_METHODS = new Set(['POST', 'PATCH', 'PUT', 'DELETE']);

/**
 * Ghi audit log cho mọi request admin có side-effect (POST/PATCH/PUT/DELETE).
 * Trigger khi: route có @Roles('ADMIN') HOẶC path bắt đầu bằng /api/admin.
 * Lỗi ghi log không được phép làm fail request — chỉ log warning.
 */
@Injectable()
export class AuditInterceptor implements NestInterceptor {
  private readonly logger = new Logger(AuditInterceptor.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly reflector: Reflector,
  ) {}

  intercept(ctx: ExecutionContext, next: CallHandler): Observable<unknown> {
    const http = ctx.switchToHttp();
    const req = http.getRequest<Request & { user?: AuthUser }>();
    const res = http.getResponse<Response>();

    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      ctx.getHandler(),
      ctx.getClass(),
    ]);
    const roles = this.reflector.getAllAndOverride<string[]>(ROLES_KEY, [
      ctx.getHandler(),
      ctx.getClass(),
    ]);
    const isAdminRoute =
      (roles && roles.includes('ADMIN')) || req.path.startsWith('/api/admin');
    const shouldAudit =
      !isPublic && isAdminRoute && WRITE_METHODS.has(req.method);

    if (!shouldAudit) return next.handle();

    return next.handle().pipe(
      tap({
        next: () => void this.write(req, res, ctx),
        error: () => void this.write(req, res, ctx),
      }),
    );
  }

  private async write(
    req: Request & { user?: AuthUser },
    res: Response,
    ctx: ExecutionContext,
  ): Promise<void> {
    try {
      const handler = ctx.getHandler();
      const cls = ctx.getClass();
      const action = `${cls.name}.${handler.name}`;
      const ip =
        (req.headers['x-forwarded-for'] as string | undefined)?.split(',')[0] ??
        req.socket.remoteAddress ??
        null;

      // Lưu params + 1 phần body — body có thể chứa secret nên loại password/token.
      const body = req.body as Record<string, unknown> | undefined;
      const safeBody = body
        ? Object.fromEntries(
            Object.entries(body).filter(
              ([k]) => !/password|secret|token|hash/i.test(k),
            ),
          )
        : undefined;

      const params = req.params as Record<string, string>;
      const targetId =
        params.id ??
        params.courseId ??
        params.chapterId ??
        params.userId ??
        null;

      await this.prisma.auditLog.create({
        data: {
          actorId: req.user?.id ?? null,
          actorEmail: null,
          action,
          method: req.method,
          path: req.originalUrl ?? req.url,
          targetType: cls.name.replace(/Controller$/, ''),
          targetId,
          statusCode: res.statusCode,
          ip,
          userAgent: req.headers['user-agent'] ?? null,
          metadata:
            safeBody === undefined
              ? Prisma.JsonNull
              : (safeBody as Prisma.InputJsonValue),
        },
      });
    } catch (err) {
      this.logger.warn(`Audit log write failed: ${(err as Error).message}`);
    }
  }
}
