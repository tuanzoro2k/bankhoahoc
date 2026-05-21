import {
  Body,
  Controller,
  Delete,
  ForbiddenException,
  Get,
  NotFoundException,
  Param,
  Patch,
  Post,
} from '@nestjs/common';
import {
  CurrentUser,
  type AuthUser,
} from '../../common/decorators/current-user.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import { PrismaService } from '../../prisma/prisma.service';
import { LessonsService } from './lessons.service';
import {
  CreateLessonDto,
  ReorderLessonsDto,
  UpdateLessonDto,
} from './dto/lesson.dto';

@Controller()
export class LessonsController {
  constructor(
    private readonly lessons: LessonsService,
    private readonly prisma: PrismaService,
  ) {}

  @Get('lessons/:id')
  async getOne(@Param('id') id: string, @CurrentUser() user: AuthUser) {
    const lesson = await this.prisma.lesson.findUnique({
      where: { id },
      include: {
        chapter: { select: { id: true, courseId: true, title: true } },
      },
    });
    if (!lesson) throw new NotFoundException();

    const hasAccess =
      user.role === 'ADMIN' ||
      lesson.isFreePreview ||
      (await this.lessons.hasCourseAccess(user.id, lesson.chapter.courseId));
    if (!hasAccess) throw new ForbiddenException('Bạn cần mua khóa học');

    return lesson;
  }

  @Get('lessons/:id/video-token')
  async videoToken(@Param('id') id: string, @CurrentUser() user: AuthUser) {
    const lesson = await this.prisma.lesson.findUnique({
      where: { id },
      select: {
        id: true,
        isFreePreview: true,
        chapter: { select: { courseId: true } },
      },
    });
    if (!lesson) throw new NotFoundException();

    const hasAccess =
      user.role === 'ADMIN' ||
      lesson.isFreePreview ||
      (await this.lessons.hasCourseAccess(user.id, lesson.chapter.courseId));
    if (!hasAccess) throw new ForbiddenException('Bạn cần mua khóa học');

    return this.lessons.issueVideoToken(id, user.id);
  }

  // -------- ADMIN --------
  @Roles('ADMIN')
  @Post('admin/chapters/:chapterId/lessons')
  adminCreate(
    @Param('chapterId') chapterId: string,
    @Body() dto: CreateLessonDto,
  ) {
    return this.lessons.adminCreate(chapterId, dto);
  }

  @Roles('ADMIN')
  @Patch('admin/lessons/reorder')
  adminReorder(@Body() dto: ReorderLessonsDto) {
    return this.lessons.adminReorder(dto);
  }

  @Roles('ADMIN')
  @Get('admin/lessons/:id')
  adminGet(@Param('id') id: string) {
    return this.lessons.adminGetById(id);
  }

  @Roles('ADMIN')
  @Patch('admin/lessons/:id')
  adminUpdate(@Param('id') id: string, @Body() dto: UpdateLessonDto) {
    return this.lessons.adminUpdate(id, dto);
  }

  @Roles('ADMIN')
  @Delete('admin/lessons/:id')
  adminDelete(@Param('id') id: string) {
    return this.lessons.adminDelete(id);
  }
}
