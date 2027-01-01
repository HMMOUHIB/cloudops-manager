import { Transform } from 'class-transformer';
import { IsIn, IsInt, IsOptional, IsUUID, Max, Min } from 'class-validator';
import { RANGE_KEYS, type RangeKey } from '../../monitoring/dto/monitoring.dto.js';

export class DashboardQueryDto {
  /** Restrict every figure to one project */
  @IsOptional()
  @IsUUID()
  projectId?: string;

  /** Window used for averages, availability and trends */
  @IsOptional()
  @IsIn(RANGE_KEYS)
  range: RangeKey = '24h';
}

export class ActivityQueryDto {
  @IsOptional()
  @Transform(({ value }) => Number(value))
  @IsInt()
  @Min(1)
  @Max(50)
  limit: number = 10;
}

export class DashboardSummaryResponse {
  range: RangeKey;
  projects: { total: number; active: number };
  servers: { total: number; healthy: number; warning: number; critical: number; offline: number; maintenance: number };
  applications: { total: number; running: number; stopped: number; deploying: number; failed: number };
  alerts: { active: number; bySeverity: { INFO: number; WARNING: number; CRITICAL: number }; affectedServers: number };
  incidents: { open: number };
  /** Percentage of samples where servers were reachable within the range (null if no data) */
  availability: number | null;
  avgCpu: number | null;
  avgMemory: number | null;
  /** Always SIMULATED for now */
  metricsSource: string;
}
