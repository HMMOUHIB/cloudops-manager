import { OmitType, PartialType } from '@nestjs/swagger';
import { IsEnum, IsOptional, IsString, IsUUID, MaxLength, MinLength } from 'class-validator';
import { PageQueryDto } from '../../common/dto/page-query.dto.js';
import { IncidentEventType, IncidentStatus, Severity } from '../../generated/prisma/client.js';

export class IncidentEventResponse {
  id: string;
  type: IncidentEventType;
  message: string;
  createdAt: Date;
  author: { id: string; name: string } | null;
}

export class IncidentResponse {
  id: string;
  title: string;
  description: string | null;
  severity: Severity;
  status: IncidentStatus;
  projectId: string;
  serverId: string | null;
  startedAt: Date;
  resolvedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
  project: { id: string; name: string };
  server: { id: string; name: string } | null;
  assignee: { id: string; name: string } | null;
  reporter: { id: string; name: string } | null;
  _count: { alerts: number };
}

export class IncidentDetailResponse extends IncidentResponse {
  events: IncidentEventResponse[];
  alerts: { id: string; severity: Severity; status: string; message: string; triggeredAt: Date }[];
}

export class CreateIncidentDto {
  @IsString()
  @MinLength(3)
  @MaxLength(150)
  title: string;

  @IsOptional()
  @IsString()
  @MaxLength(2000)
  description?: string;

  @IsEnum(Severity)
  severity: Severity;

  @IsUUID()
  projectId: string;

  @IsOptional()
  @IsUUID()
  serverId?: string;

  @IsOptional()
  @IsUUID()
  assigneeId?: string;
}

/** Status goes through POST /incidents/:id/status; project and server cannot change. */
export class UpdateIncidentDto extends PartialType(OmitType(CreateIncidentDto, ['projectId', 'serverId'] as const)) {}

export class ChangeStatusDto {
  @IsEnum(IncidentStatus)
  status: IncidentStatus;

  /** Optional note stored in the incident timeline */
  @IsOptional()
  @IsString()
  @MaxLength(1000)
  comment?: string;
}

export class AddCommentDto {
  @IsString()
  @MinLength(1)
  @MaxLength(1000)
  message: string;
}

export class ListIncidentsQueryDto extends PageQueryDto {
  @IsOptional()
  @IsEnum(IncidentStatus)
  status?: IncidentStatus;

  @IsOptional()
  @IsEnum(Severity)
  severity?: Severity;

  @IsOptional()
  @IsUUID()
  projectId?: string;

  @IsOptional()
  @IsUUID()
  serverId?: string;

  @IsOptional()
  @IsUUID()
  assigneeId?: string;
}
