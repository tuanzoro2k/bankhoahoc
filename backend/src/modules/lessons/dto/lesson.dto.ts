import {
  IsArray,
  IsBoolean,
  IsEnum,
  IsInt,
  IsOptional,
  IsString,
  Matches,
  Min,
  ValidateNested,
} from 'class-validator';
import { Type } from 'class-transformer';
import { LessonType } from '@prisma/client';

export class CreateLessonDto {
  @IsString()
  title!: string;

  @IsString()
  @Matches(/^[a-z0-9](?:[a-z0-9-]*[a-z0-9])?$/, {
    message: 'slug chỉ gồm chữ thường, số, dấu gạch nối',
  })
  slug!: string;

  @IsOptional()
  @IsEnum(LessonType)
  type?: LessonType;

  @IsOptional()
  @IsString()
  videoKey?: string;

  @IsOptional()
  @IsInt()
  @Min(0)
  videoDurMin?: number;

  @IsOptional()
  @IsString()
  contentMd?: string;

  @IsOptional()
  @IsString()
  attachmentUrl?: string;

  @IsOptional()
  @IsBoolean()
  isFreePreview?: boolean;

  @IsOptional()
  @IsInt()
  @Min(0)
  sortOrder?: number;
}

export class UpdateLessonDto {
  @IsOptional() @IsString() title?: string;
  @IsOptional() @IsString() slug?: string;
  @IsOptional() @IsEnum(LessonType) type?: LessonType;
  @IsOptional() @IsString() videoKey?: string;
  @IsOptional() @IsInt() @Min(0) videoDurMin?: number;
  @IsOptional() @IsString() contentMd?: string;
  @IsOptional() @IsString() attachmentUrl?: string;
  @IsOptional() @IsBoolean() isFreePreview?: boolean;
  @IsOptional() @IsInt() @Min(0) sortOrder?: number;
}

class LessonReorderItem {
  @IsString() id!: string;
  @IsString() chapterId!: string;
  @IsInt() @Min(0) sortOrder!: number;
}

export class ReorderLessonsDto {
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => LessonReorderItem)
  items!: LessonReorderItem[];
}
