import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';

@Injectable()
export class AdminService {
  constructor(private readonly prisma: PrismaService) {}

  async dashboardStats() {
    const now = new Date();
    const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 3600 * 1000);

    const [
      totalUsers,
      totalAdmins,
      newUsers30d,
      totalCourses,
      publishedCourses,
      totalChapters,
      totalLessons,
      newCourses30d,
      categoryDist,
      latestCourses,
      latestUsers,
    ] = await Promise.all([
      this.prisma.user.count(),
      this.prisma.user.count({ where: { role: 'ADMIN' } }),
      this.prisma.user.count({ where: { createdAt: { gte: thirtyDaysAgo } } }),
      this.prisma.course.count(),
      this.prisma.course.count({ where: { isPublished: true } }),
      this.prisma.chapter.count(),
      this.prisma.lesson.count(),
      this.prisma.course.count({
        where: { createdAt: { gte: thirtyDaysAgo } },
      }),
      this.prisma.course.groupBy({
        by: ['categoryId'],
        _count: { _all: true },
      }),
      this.prisma.course.findMany({
        orderBy: { createdAt: 'desc' },
        take: 5,
        select: {
          id: true,
          slug: true,
          title: true,
          isPublished: true,
          publishedAt: true,
          createdAt: true,
        },
      }),
      this.prisma.user.findMany({
        orderBy: { createdAt: 'desc' },
        take: 5,
        select: {
          id: true,
          email: true,
          fullName: true,
          role: true,
          createdAt: true,
        },
      }),
    ]);

    const categoryIds = categoryDist.map((c) => c.categoryId);
    const categories = await this.prisma.category.findMany({
      where: { id: { in: categoryIds } },
      select: { id: true, name: true, slug: true },
    });
    const catMap = new Map(categories.map((c) => [c.id, c]));
    const coursesByCategory = categoryDist
      .map((c) => ({
        category: catMap.get(c.categoryId) ?? {
          id: c.categoryId,
          name: '(deleted)',
          slug: '',
        },
        count: c._count._all,
      }))
      .sort((a, b) => b.count - a.count);

    return {
      users: {
        total: totalUsers,
        admins: totalAdmins,
        new30d: newUsers30d,
      },
      courses: {
        total: totalCourses,
        published: publishedCourses,
        draft: totalCourses - publishedCourses,
        new30d: newCourses30d,
      },
      content: {
        chapters: totalChapters,
        lessons: totalLessons,
      },
      // Sprint 4 chưa làm — revenue/orders giữ 0 để frontend không cần đặc biệt.
      revenue: {
        total30dVnd: 0,
        ordersPaid30d: 0,
      },
      coursesByCategory,
      latestCourses,
      latestUsers,
    };
  }

  async recentAuditLogs(limit = 50) {
    return this.prisma.auditLog.findMany({
      orderBy: { createdAt: 'desc' },
      take: Math.min(limit, 200),
    });
  }
}
