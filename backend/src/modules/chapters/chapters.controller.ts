import { Body, Controller, Delete, Param, Patch, Post } from '@nestjs/common';
import { Roles } from '../../common/decorators/roles.decorator';
import { ChaptersService } from './chapters.service';
import {
  CreateChapterDto,
  ReorderChaptersDto,
  UpdateChapterDto,
} from './dto/chapter.dto';

@Roles('ADMIN')
@Controller('admin')
export class ChaptersController {
  constructor(private readonly chapters: ChaptersService) {}

  @Post('courses/:courseId/chapters')
  create(@Param('courseId') courseId: string, @Body() dto: CreateChapterDto) {
    return this.chapters.create(courseId, dto);
  }

  @Patch('chapters/reorder')
  reorder(@Body() dto: ReorderChaptersDto) {
    return this.chapters.reorder(dto);
  }

  @Patch('chapters/:id')
  update(@Param('id') id: string, @Body() dto: UpdateChapterDto) {
    return this.chapters.update(id, dto);
  }

  @Delete('chapters/:id')
  remove(@Param('id') id: string) {
    return this.chapters.remove(id);
  }
}
