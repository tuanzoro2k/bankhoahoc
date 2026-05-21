import { IsInt, IsOptional, IsString, Matches, Min } from 'class-validator';

export class CreateCategoryDto {
  @IsString()
  name!: string;

  @IsString()
  @Matches(/^[a-z0-9](?:[a-z0-9-]*[a-z0-9])?$/, {
    message: 'slug chỉ gồm chữ thường, số, dấu gạch nối',
  })
  slug!: string;

  @IsOptional()
  @IsString()
  iconUrl?: string;

  @IsOptional()
  @IsInt()
  @Min(0)
  sortOrder?: number;
}

export class UpdateCategoryDto {
  @IsOptional() @IsString() name?: string;
  @IsOptional()
  @IsString()
  @Matches(/^[a-z0-9](?:[a-z0-9-]*[a-z0-9])?$/, {
    message: 'slug chỉ gồm chữ thường, số, dấu gạch nối',
  })
  slug?: string;
  @IsOptional() @IsString() iconUrl?: string;
  @IsOptional() @IsInt() @Min(0) sortOrder?: number;
}
