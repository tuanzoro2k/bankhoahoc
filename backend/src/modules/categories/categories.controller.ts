import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
} from '@nestjs/common';
import { Public } from '../../common/decorators/public.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import { CategoriesService } from './categories.service';
import { CreateCategoryDto, UpdateCategoryDto } from './dto/category.dto';

@Controller()
export class CategoriesController {
  constructor(private readonly categories: CategoriesService) {}

  @Public()
  @Get('categories')
  async list() {
    return { items: await this.categories.list() };
  }

  // -------- ADMIN --------
  @Roles('ADMIN')
  @Post('admin/categories')
  adminCreate(@Body() dto: CreateCategoryDto) {
    return this.categories.adminCreate(dto);
  }

  @Roles('ADMIN')
  @Patch('admin/categories/:id')
  adminUpdate(@Param('id') id: string, @Body() dto: UpdateCategoryDto) {
    return this.categories.adminUpdate(id, dto);
  }

  @Roles('ADMIN')
  @Delete('admin/categories/:id')
  adminDelete(@Param('id') id: string) {
    return this.categories.adminDelete(id);
  }
}
