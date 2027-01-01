import { PartialType } from '@nestjs/swagger';
import { IsEnum, IsOptional, IsString, IsUUID, MaxLength, MinLength } from 'class-validator';
import { PageQueryDto } from '../../common/dto/page-query.dto.js';
import { ProjectStatus } from '../../generated/prisma/client.js';

export class ProjectResponse {
  id: string;
  name: string;
  description: string | null;
  status: ProjectStatus;
  teamId: string | null;
  team: { id: string; name: string } | null;
  createdAt: Date;
  updatedAt: Date;
  _count: { environments: number; assignments: number };
}

export class ProjectDetailResponse extends ProjectResponse {
  environments: { id: string; name: string; type: string; _count: { servers: number } }[];
  assignments: { id: string; userId: string; assignedAt: Date; user: { id: string; name: string; email: string; role: string } }[];
}

export class CreateProjectDto {
  /** Unique project name */
  @IsString()
  @MinLength(2)
  @MaxLength(100)
  name: string;

  @IsOptional()
  @IsString()
  @MaxLength(1000)
  description?: string;

  @IsOptional()
  @IsEnum(ProjectStatus)
  status?: ProjectStatus;

  /** Owning team: all its members get access to the project */
  @IsOptional()
  @IsUUID()
  teamId?: string;
}

export class UpdateProjectDto extends PartialType(CreateProjectDto) {}

export class ListProjectsQueryDto extends PageQueryDto {
  @IsOptional()
  @IsEnum(ProjectStatus)
  status?: ProjectStatus;

  @IsOptional()
  @IsUUID()
  teamId?: string;
}

export class AssignUserDto {
  @IsUUID()
  userId: string;
}
