import {
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { LessonsService } from '../lessons/lessons.service';
import { UpsertProgressDto } from './dto/upsert-progress.dto';

@Injectable()
export class ProgressService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly lessons: LessonsService,
  ) {}

  async upsertLesson(userId: string, lessonId: string, dto: UpsertProgressDto) {
    const lesson = await this.prisma.lesson.findUnique({
      where: { id: lessonId },
      select: { id: true, chapter: { select: { courseId: true } } },
    });
    if (!lesson) throw new NotFoundException();

    const courseId = lesson.chapter.courseId;
    const hasAccess = await this.lessons.hasCourseAccess(userId, courseId);
    if (!hasAccess) throw new ForbiddenException('Bạn cần mua khóa học');

    return this.prisma.progress.upsert({
      where: { userId_lessonId: { userId, lessonId } },
      update: {
        watchedSec: { set: dto.watchedSec },
        lastPositionSec: dto.lastPositionSec,
        ...(dto.isCompleted !== undefined
          ? { isCompleted: dto.isCompleted }
          : {}),
      },
      create: {
        userId,
        lessonId,
        courseId,
        watchedSec: dto.watchedSec,
        lastPositionSec: dto.lastPositionSec,
        isCompleted: dto.isCompleted ?? false,
      },
    });
  }

  async listForCourse(userId: string, courseId: string) {
    const hasAccess = await this.lessons.hasCourseAccess(userId, courseId);
    if (!hasAccess) throw new ForbiddenException('Bạn cần mua khóa học');

    return this.prisma.progress.findMany({
      where: { userId, courseId },
      select: {
        lessonId: true,
        watchedSec: true,
        lastPositionSec: true,
        isCompleted: true,
        updatedAt: true,
      },
    });
  }
}
