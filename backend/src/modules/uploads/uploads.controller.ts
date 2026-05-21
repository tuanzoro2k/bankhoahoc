import {
  BadRequestException,
  Controller,
  Post,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import { UploadsService } from './uploads.service';

const MB = 1024 * 1024;
const IMAGE_MIME = new Set(['image/jpeg', 'image/png', 'image/webp']);
const DOC_MIME = new Set([
  'application/pdf',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
]);
const VIDEO_MIME_PREFIX = 'video/';

function assertImage(file?: Express.Multer.File, maxBytes = 5 * MB): void {
  if (!file) throw new BadRequestException('Thiếu file');
  if (!IMAGE_MIME.has(file.mimetype))
    throw new BadRequestException('Chỉ chấp nhận JPG/PNG/WEBP');
  if (file.size > maxBytes)
    throw new BadRequestException(`File quá lớn (max ${maxBytes / MB}MB)`);
}

function assertDoc(file?: Express.Multer.File, maxBytes = 50 * MB): void {
  if (!file) throw new BadRequestException('Thiếu file');
  if (!DOC_MIME.has(file.mimetype))
    throw new BadRequestException('Chỉ chấp nhận PDF/DOC/DOCX');
  if (file.size > maxBytes)
    throw new BadRequestException(`File quá lớn (max ${maxBytes / MB}MB)`);
}

function assertVideo(file?: Express.Multer.File, maxBytes = 500 * MB): void {
  if (!file) throw new BadRequestException('Thiếu file');
  if (!file.mimetype.startsWith(VIDEO_MIME_PREFIX))
    throw new BadRequestException('Chỉ chấp nhận file video');
  if (file.size > maxBytes)
    throw new BadRequestException(`File quá lớn (max ${maxBytes / MB}MB)`);
}

@Controller()
export class UploadsController {
  constructor(private readonly uploads: UploadsService) {}

  @Post('uploads/avatar')
  @UseInterceptors(FileInterceptor('file', { limits: { fileSize: 5 * MB } }))
  async avatar(
    @UploadedFile() file: Express.Multer.File,
    @CurrentUser('id') userId: string,
  ) {
    assertImage(file, 5 * MB);
    return this.uploads.uploadBuffer('user-avatars', file, `${userId}/`);
  }

  @Roles('ADMIN')
  @Post('admin/uploads/thumbnail')
  @UseInterceptors(FileInterceptor('file', { limits: { fileSize: 5 * MB } }))
  async thumbnail(@UploadedFile() file: Express.Multer.File) {
    assertImage(file, 5 * MB);
    return this.uploads.uploadBuffer('course-thumbnails', file);
  }

  @Roles('ADMIN')
  @Post('admin/uploads/blog-cover')
  @UseInterceptors(FileInterceptor('file', { limits: { fileSize: 5 * MB } }))
  async blogCover(@UploadedFile() file: Express.Multer.File) {
    assertImage(file, 5 * MB);
    return this.uploads.uploadBuffer('blog-covers', file);
  }

  @Roles('ADMIN')
  @Post('admin/uploads/lesson-doc')
  @UseInterceptors(FileInterceptor('file', { limits: { fileSize: 50 * MB } }))
  async doc(@UploadedFile() file: Express.Multer.File) {
    assertDoc(file, 50 * MB);
    return this.uploads.uploadBuffer('lesson-docs', file);
  }

  @Roles('ADMIN')
  @Post('admin/uploads/lesson-video')
  @UseInterceptors(FileInterceptor('file', { limits: { fileSize: 500 * MB } }))
  async video(@UploadedFile() file: Express.Multer.File) {
    assertVideo(file, 500 * MB);
    // Video bucket private → trả key, frontend lưu vào lesson.videoKey.
    // Playback URL sẽ được issue qua /lessons/:id/video-token.
    const result = await this.uploads.uploadBuffer('lesson-videos', file);
    return { ...result, url: null };
  }
}
