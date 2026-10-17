import { OmitType, PartialType } from '@nestjs/swagger';
import { IsEnum, IsOptional, IsString, IsUUID, MaxLength, MinLength } from 'class-validator';
import { PageQueryDto } from '../../common/dto/page-query.dto.js';
import { EnvironmentType } from '../../generated/prisma/client.js';

export class EnvironmentResponse {
  id: string;
  projectId: string;
  name: string;
  type: EnvironmentType;
  description: string | null;
  createdAt: Date;
  updatedAt: Date;
  project: { id: string; name: string };
  _count: { servers: number };
}

export class CreateEnvironmentDto {
  @IsUUID()
  projectId: string;

  /** Unique inside its project, e.g. "Production" */
  @IsString()
  @MinLength(2)
  @MaxLength(60)
  name: string;

  @IsEnum(EnvironmentType)
  type: EnvironmentType;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  description?: string;
}

/** The project of an environment cannot change after creation. */
export class UpdateEnvironmentDto extends PartialType(OmitType(CreateEnvironmentDto, ['projectId'] as const)) {}

export class ListEnvironmentsQueryDto extends PageQueryDto {
  @IsOptional()
  @IsUUID()
  projectId?: string;

  @IsOptional()
  @IsEnum(EnvironmentType)
  type?: EnvironmentType;
}
