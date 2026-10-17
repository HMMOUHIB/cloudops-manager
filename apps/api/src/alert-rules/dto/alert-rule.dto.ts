import { OmitType, PartialType } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsBoolean, IsEnum, IsNumber, IsOptional, IsString, IsUUID, Max, MaxLength, Min, MinLength } from 'class-validator';
import { PageQueryDto } from '../../common/dto/page-query.dto.js';
import { AlertMetric, Comparison, Severity } from '../../generated/prisma/client.js';

const toBool = ({ value }: { value: unknown }) => (value === 'true' ? true : value === 'false' ? false : value);

export class AlertRuleResponse {
  id: string;
  name: string;
  projectId: string;
  serverId: string | null;
  metric: AlertMetric;
  comparison: Comparison;
  /** Percentage 0-100 (for AVAILABILITY: 100 = reachable, 0 = unreachable) */
  threshold: number;
  severity: Severity;
  enabled: boolean;
  createdAt: Date;
  updatedAt: Date;
  project: { id: string; name: string };
  server: { id: string; name: string } | null;
}

export class CreateAlertRuleDto {
  @IsString()
  @MinLength(2)
  @MaxLength(100)
  name: string;

  @IsUUID()
  projectId: string;

  /** Omit to apply the rule to every server of the project */
  @IsOptional()
  @IsUUID()
  serverId?: string;

  @IsEnum(AlertMetric)
  metric: AlertMetric;

  /** GT: alert when value > threshold. LT: alert when value < threshold. Default GT */
  @IsOptional()
  @IsEnum(Comparison)
  comparison?: Comparison;

  /** 0-100 */
  @IsNumber()
  @Min(0)
  @Max(100)
  threshold: number;

  @IsOptional()
  @IsEnum(Severity)
  severity?: Severity;

  @IsOptional()
  @IsBoolean()
  enabled?: boolean;
}

/** A rule cannot move to another project after creation. */
export class UpdateAlertRuleDto extends PartialType(OmitType(CreateAlertRuleDto, ['projectId'] as const)) {}

export class ListAlertRulesQueryDto extends PageQueryDto {
  @IsOptional()
  @IsUUID()
  projectId?: string;

  @IsOptional()
  @IsUUID()
  serverId?: string;

  @IsOptional()
  @IsEnum(AlertMetric)
  metric?: AlertMetric;

  @IsOptional()
  @IsEnum(Severity)
  severity?: Severity;

  @IsOptional()
  @Transform(toBool)
  @IsBoolean()
  enabled?: boolean;
}
