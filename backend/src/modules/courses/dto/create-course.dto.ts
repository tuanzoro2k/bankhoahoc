import {
  IsBoolean,
  IsInt,
  IsOptional,
  IsString,
  Matches,
  Min,
} from 'class-validator';

export class CreateCourseDto {
  @IsString()
  title!: string;

  @IsString()
  @Matches(/^[a-z0-9](?:[a-z0-9-]*[a-z0-9])?$/, {
    message: 'slug chỉ gồm chữ thường, số, dấu gạch nối',
  })
  slug!: string;

  @IsOptional()
  @IsString()
  subtitle?: string;

  @IsString()
  description!: string;

  @IsInt()
  @Min(0)
  priceVnd!: number;

  @IsOptional()
  @IsInt()
  @Min(0)
  discountVnd?: number;

  @IsString()
  categoryId!: string;

  @IsOptional()
  @IsString()
  thumbnailUrl?: string;

  @IsOptional()
  @IsString()
  level?: string;

  @IsOptional()
  @IsBoolean()
  isFreePreview?: boolean;
}

export class UpdateCourseDto {
  @IsOptional() @IsString() title?: string;
  @IsOptional()
  @IsString()
  @Matches(/^[a-z0-9](?:[a-z0-9-]*[a-z0-9])?$/, {
    message: 'slug chỉ gồm chữ thường, số, dấu gạch nối',
  })
  slug?: string;
  @IsOptional() @IsString() subtitle?: string;
  @IsOptional() @IsString() description?: string;
  @IsOptional() @IsInt() @Min(0) priceVnd?: number;
  @IsOptional() @IsInt() @Min(0) discountVnd?: number;
  @IsOptional() @IsString() categoryId?: string;
  @IsOptional() @IsString() thumbnailUrl?: string;
  @IsOptional() @IsString() level?: string;
  @IsOptional() @IsBoolean() isFreePreview?: boolean;
}
