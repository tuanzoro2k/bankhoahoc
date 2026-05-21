import {
  IsArray,
  IsInt,
  IsOptional,
  IsString,
  Min,
  ValidateNested,
} from 'class-validator';
import { Type } from 'class-transformer';

export class CreateChapterDto {
  @IsString()
  title!: string;

  @IsOptional()
  @IsInt()
  @Min(0)
  sortOrder?: number;
}

export class UpdateChapterDto {
  @IsOptional() @IsString() title?: string;
  @IsOptional() @IsInt() @Min(0) sortOrder?: number;
}

class ReorderItem {
  @IsString() id!: string;
  @IsInt() @Min(0) sortOrder!: number;
}

export class ReorderChaptersDto {
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => ReorderItem)
  items!: ReorderItem[];
}
