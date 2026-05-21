import { IsBoolean, IsInt, IsOptional, Min } from 'class-validator';

export class UpsertProgressDto {
  @IsInt()
  @Min(0)
  watchedSec!: number;

  @IsInt()
  @Min(0)
  lastPositionSec!: number;

  @IsOptional()
  @IsBoolean()
  isCompleted?: boolean;
}
