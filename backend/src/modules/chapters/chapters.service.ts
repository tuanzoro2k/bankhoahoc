import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { CoursesService } from '../courses/courses.service';
import {
  CreateChapterDto,
  ReorderChaptersDto,
  UpdateChapterDto,
} from './dto/chapter.dto';

@Injectable()
export class ChaptersService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly courses: CoursesService,
  ) {}

  async create(courseId: string, dto: CreateChapterDto) {
    const course = await this.prisma.course.findUnique({
      where: { id: courseId },
    });
    if (!course) throw new NotFoundException('Course không tồn tại');
    const chapter = await this.prisma.chapter.create({
      data: { courseId, title: dto.title, sortOrder: dto.sortOrder ?? 0 },
    });
    await this.courses.invalidateCourse(course.slug);
    return chapter;
  }

  async update(id: string, dto: UpdateChapterDto) {
    const chapter = await this.prisma.chapter.findUnique({
      where: { id },
      include: { course: { select: { slug: true } } },
    });
    if (!chapter) throw new NotFoundException();
    const updated = await this.prisma.chapter.update({
      where: { id },
      data: dto,
    });
    await this.courses.invalidateCourse(chapter.course.slug);
    return updated;
  }

  async remove(id: string) {
    const chapter = await this.prisma.chapter.findUnique({
      where: { id },
      include: { course: { select: { slug: true } } },
    });
    if (!chapter) throw new NotFoundException();
    await this.prisma.chapter.delete({ where: { id } });
    await this.courses.invalidateCourse(chapter.course.slug);
    return { ok: true };
  }

  async reorder(dto: ReorderChaptersDto) {
    const ids = dto.items.map((i) => i.id);
    const chapters = await this.prisma.chapter.findMany({
      where: { id: { in: ids } },
      include: { course: { select: { slug: true } } },
    });
    const slugs = new Set(chapters.map((c) => c.course.slug));
    await this.prisma.$transaction(
      dto.items.map((it) =>
        this.prisma.chapter.update({
          where: { id: it.id },
          data: { sortOrder: it.sortOrder },
        }),
      ),
    );
    for (const slug of slugs) await this.courses.invalidateCourse(slug);
    return { ok: true };
  }
}
