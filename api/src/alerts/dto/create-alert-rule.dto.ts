import { IsBoolean, IsEnum, IsNumber, IsOptional, IsString, Max, Min, MinLength } from 'class-validator';
import { AlertMetric, AlertSeverity } from '../entities/alert-rule.entity';

export class CreateAlertRuleDto {
  @IsString()
  @MinLength(2)
  name: string;

  @IsEnum(AlertMetric)
  metric: AlertMetric;

  @IsOptional()
  @IsNumber()
  @Min(0)
  @Max(100)
  threshold?: number;

  @IsEnum(AlertSeverity)
  severity: AlertSeverity;

  @IsOptional()
  @IsBoolean()
  enabled?: boolean;
}
