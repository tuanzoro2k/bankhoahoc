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
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { BlogService } from './blog.service';
import { ListBlogPostsDto } from './dto/list-blog-posts.dto';
import {
  CreateBlogPostDto,
  UpdateBlogPostDto,
} from './dto/create-blog-post.dto';

@Controller()
export class BlogController {
  constructor(private readonly blog: BlogService) {}

  @Public()
  @Get('blog')
  list(@Query() dto: ListBlogPostsDto) {
    return this.blog.list(dto);
  }

  @Public()
  @Get('blog/:slug')
  detail(@Param('slug') slug: string) {
    return this.blog.getBySlug(slug);
  }

  // -------- ADMIN --------
  @Roles('ADMIN')
  @Get('admin/blog')
  adminList() {
    return this.blog.adminList();
  }

  @Roles('ADMIN')
  @Get('admin/blog/:id')
  adminGetById(@Param('id') id: string) {
    return this.blog.adminGetById(id);
  }

  @Roles('ADMIN')
  @Post('admin/blog')
  adminCreate(
    @CurrentUser('id') authorId: string,
    @Body() dto: CreateBlogPostDto,
  ) {
    return this.blog.adminCreate(dto, authorId);
  }

  @Roles('ADMIN')
  @Patch('admin/blog/:id')
  adminUpdate(@Param('id') id: string, @Body() dto: UpdateBlogPostDto) {
    return this.blog.adminUpdate(id, dto);
  }

  @Roles('ADMIN')
  @Delete('admin/blog/:id')
  adminDelete(@Param('id') id: string) {
    return this.blog.adminDelete(id);
  }

  @Roles('ADMIN')
  @Post('admin/blog/:id/publish')
  adminPublish(@Param('id') id: string) {
    return this.blog.adminPublish(id);
  }
}
