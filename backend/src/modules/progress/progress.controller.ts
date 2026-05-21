import { Body, Controller, Get, Param, Post } from '@nestjs/common';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { ProgressService } from './progress.service';
import { UpsertProgressDto } from './dto/upsert-progress.dto';

@Controller('progress')
export class ProgressController {
  constructor(private readonly progress: ProgressService) {}

  @Post('lessons/:lessonId')
  upsert(
    @CurrentUser('id') userId: string,
    @Param('lessonId') lessonId: string,
    @Body() dto: UpsertProgressDto,
  ) {
    return this.progress.upsertLesson(userId, lessonId, dto);
  }

  @Get('courses/:courseId')
  async list(
    @CurrentUser('id') userId: string,
    @Param('courseId') courseId: string,
  ) {
    return { items: await this.progress.listForCourse(userId, courseId) };
  }
}
