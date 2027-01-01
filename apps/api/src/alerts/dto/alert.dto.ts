import { IsEnum, IsOptional, IsUUID } from 'class-validator';
import { PageQueryDto } from '../../common/dto/page-query.dto.js';
import { AlertStatus, Severity } from '../../generated/prisma/client.js';

export class AlertResponse {
  id: string;
  ruleId: string;
  serverId: string;
  incidentId: string | null;
  severity: Severity;
  status: AlertStatus;
  message: string;
  /** Value of the watched metric that triggered (or last updated) the alert */
  value: number;
  triggeredAt: Date;
  acknowledgedAt: Date | null;
  resolvedAt: Date | null;
  rule: { id: string; name: string; metric: string; comparison: string; threshold: number };
  server: { id: string; name: string; environment: { name: string; project: { id: string; name: string } } };
  acknowledgedBy: { id: string; name: string } | null;
}

export class ListAlertsQueryDto extends PageQueryDto {
  @IsOptional()
  @IsEnum(AlertStatus)
  status?: AlertStatus;

  @IsOptional()
  @IsEnum(Severity)
  severity?: Severity;

  @IsOptional()
  @IsUUID()
  serverId?: string;

  @IsOptional()
  @IsUUID()
  projectId?: string;
}
