import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { Public } from '../../common/decorators/public.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import { CoursesService } from './courses.service';
import { ListCoursesDto } from './dto/list-courses.dto';
import { CreateCourseDto, UpdateCourseDto } from './dto/create-course.dto';

@Controller()
export class CoursesController {
  constructor(private readonly courses: CoursesService) {}

  @Public()
  @Get('courses')
  list(@Query() dto: ListCoursesDto) {
    return this.courses.list(dto);
  }

  @Public()
  @Get('courses/:slug')
  detail(@Param('slug') slug: string) {
    return this.courses.getBySlug(slug);
  }

  // -------- ADMIN --------
  @Roles('ADMIN')
  @Get('admin/courses')
  adminList() {
    return this.courses.adminList();
  }

  @Roles('ADMIN')
  @Get('admin/courses/:id')
  adminGetById(@Param('id') id: string) {
    return this.courses.adminGetById(id);
  }

  @Roles('ADMIN')
  @Post('admin/courses')
  adminCreate(@Body() dto: CreateCourseDto) {
    return this.courses.adminCreate(dto);
  }

  @Roles('ADMIN')
  @Patch('admin/courses/:id')
  adminUpdate(@Param('id') id: string, @Body() dto: UpdateCourseDto) {
    return this.courses.adminUpdate(id, dto);
  }

  @Roles('ADMIN')
  @Delete('admin/courses/:id')
  adminDelete(@Param('id') id: string) {
    return this.courses.adminDelete(id);
  }

  @Roles('ADMIN')
  @Post('admin/courses/:id/publish')
  adminPublish(@Param('id') id: string) {
    return this.courses.adminPublish(id);
  }
}
