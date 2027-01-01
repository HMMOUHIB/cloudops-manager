import { Type } from 'class-transformer';
import { IsIn, IsInt, IsOptional, IsString, Max, MaxLength, Min } from 'class-validator';

/** Shared pagination / search / sorting query parameters. */
export class PageQueryDto {
  /** Page number, starting at 1 */
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page: number = 1;

  /** Items per page (max 100) */
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  limit: number = 20;

  /** Free-text search on the main text fields of the resource */
  @IsOptional()
  @IsString()
  @MaxLength(100)
  search?: string;

  /** Sort field (each endpoint documents the fields it accepts) */
  @IsOptional()
  @IsString()
  @MaxLength(40)
  sortBy?: string;

  /** Sort direction */
  @IsOptional()
  @IsIn(['asc', 'desc'])
  order: 'asc' | 'desc' = 'desc';
}
