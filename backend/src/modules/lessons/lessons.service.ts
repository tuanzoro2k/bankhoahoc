import { Injectable, NotFoundException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Client as MinioClient } from 'minio';
import { createHash } from 'crypto';
import { PrismaService } from '../../prisma/prisma.service';
import { CoursesService } from '../courses/courses.service';
import {
  CreateLessonDto,
  ReorderLessonsDto,
  UpdateLessonDto,
} from './dto/lesson.dto';

const VIDEO_TOKEN_TTL_SEC = 300; // 5 phút
const MINIO_BUCKET_VIDEOS = 'lesson-videos';

@Injectable()
export class LessonsService {
  private minioClient: MinioClient | null = null;

  constructor(
    private readonly prisma: PrismaService,
    private readonly courses: CoursesService,
    private readonly config: ConfigService,
  ) {}

  // Lazy init. Dùng PUBLIC hostname (MINIO_PUBLIC_URL hoặc PUBLIC_CDN_URL hoặc
  // localhost:9000) để presigned URL trả về browser-reachable. Signature S3v4
  // bao gồm Host trong canonical request, nên client phải được config với
  // public endpoint từ đầu — không thể chỉ string-replace sau khi signed.
  private getMinio(): MinioClient {
    if (this.minioClient) return this.minioClient;
    const publicUrl =
      this.config.get<string>('MINIO_PUBLIC_URL') ??
      this.config.get<string>('PUBLIC_CDN_URL') ??
      'http://localhost:9000';
    const u = new URL(publicUrl);
    this.minioClient = new MinioClient({
      endPoint: u.hostname,
      port: Number(u.port) || (u.protocol === 'https:' ? 443 : 80),
      useSSL: u.protocol === 'https:',
      accessKey: this.config.getOrThrow<string>('MINIO_ACCESS_KEY'),
      secretKey: this.config.getOrThrow<string>('MINIO_SECRET_KEY'),
      // Bắt buộc set region — nếu không SDK sẽ gọi GetBucketLocation tới
      // endPoint để discover, mà endPoint ở đây là public hostname không
      // reachable từ backend container.
      region: this.config.get<string>('MINIO_REGION') ?? 'us-east-1',
    });
    return this.minioClient;
  }

  async issueVideoToken(lessonId: string, userId: string) {
    const lesson = await this.prisma.lesson.findUnique({
      where: { id: lessonId },
      select: { id: true, videoKey: true, type: true },
    });
    if (!lesson) throw new NotFoundException();
    if (!lesson.videoKey) throw new NotFoundException('Lesson chưa có video');

    const bunnyLibrary = this.config.get<string>('BUNNY_LIBRARY_ID');
    const bunnyKey = this.config.get<string>('BUNNY_SECURITY_KEY');

    if (bunnyLibrary && bunnyKey) {
      const expires = Math.floor(Date.now() / 1000) + VIDEO_TOKEN_TTL_SEC;
      const tokenInput = `${bunnyKey}${lesson.videoKey}${expires}${userId}`;
      const token = createHash('sha256').update(tokenInput).digest('hex');
      return {
        provider: 'bunny' as const,
        playbackUrl: `https://iframe.mediadelivery.net/embed/${bunnyLibrary}/${lesson.videoKey}?token=${token}&expires=${expires}`,
        expiresAt: new Date(expires * 1000).toISOString(),
      };
    }

    const url = await this.getMinio().presignedGetObject(
      MINIO_BUCKET_VIDEOS,
      lesson.videoKey,
      VIDEO_TOKEN_TTL_SEC,
    );
    return {
      provider: 'minio' as const,
      playbackUrl: url,
      expiresAt: new Date(
        Date.now() + VIDEO_TOKEN_TTL_SEC * 1000,
      ).toISOString(),
    };
  }

  async hasCourseAccess(userId: string, courseId: string): Promise<boolean> {
    const now = new Date();
    const access = await this.prisma.courseAccess.findFirst({
      where: {
        userId,
        courseId,
        OR: [{ expiresAt: null }, { expiresAt: { gt: now } }],
      },
      select: { id: true },
    });
    return Boolean(access);
  }

  // -------- ADMIN --------
  async adminCreate(chapterId: string, dto: CreateLessonDto) {
    const chapter = await this.prisma.chapter.findUnique({
      where: { id: chapterId },
      include: { course: { select: { slug: true } } },
    });
    if (!chapter) throw new NotFoundException('Chapter không tồn tại');
    const lesson = await this.prisma.lesson.create({
      data: { chapterId, ...dto },
    });
    await this.courses.invalidateCourse(chapter.course.slug);
    return lesson;
  }

  async adminUpdate(id: string, dto: UpdateLessonDto) {
    const lesson = await this.prisma.lesson.findUnique({
      where: { id },
      include: { chapter: { select: { course: { select: { slug: true } } } } },
    });
    if (!lesson) throw new NotFoundException();
    const updated = await this.prisma.lesson.update({
      where: { id },
      data: dto,
    });
    await this.courses.invalidateCourse(lesson.chapter.course.slug);
    return updated;
  }

  async adminDelete(id: string) {
    const lesson = await this.prisma.lesson.findUnique({
      where: { id },
      include: { chapter: { select: { course: { select: { slug: true } } } } },
    });
    if (!lesson) throw new NotFoundException();
    await this.prisma.lesson.delete({ where: { id } });
    await this.courses.invalidateCourse(lesson.chapter.course.slug);
    return { ok: true };
  }

  async adminGetById(id: string) {
    const lesson = await this.prisma.lesson.findUnique({
      where: { id },
      include: {
        chapter: {
          select: {
            id: true,
            title: true,
            courseId: true,
            course: { select: { id: true, slug: true, title: true } },
          },
        },
      },
    });
    if (!lesson) throw new NotFoundException();
    return lesson;
  }

  async adminReorder(dto: ReorderLessonsDto) {
    if (dto.items.length === 0) return { ok: true };
    const chapterIds = Array.from(new Set(dto.items.map((i) => i.chapterId)));
    const chapters = await this.prisma.chapter.findMany({
      where: { id: { in: chapterIds } },
      select: { id: true, course: { select: { slug: true } } },
    });
    const slugs = new Set(chapters.map((c) => c.course.slug));

    await this.prisma.$transaction(
      dto.items.map((it) =>
        this.prisma.lesson.update({
          where: { id: it.id },
          data: { sortOrder: it.sortOrder, chapterId: it.chapterId },
        }),
      ),
    );
    for (const slug of slugs) await this.courses.invalidateCourse(slug);
    return { ok: true };
  }
}
