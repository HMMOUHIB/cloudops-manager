import { IsIn, IsInt, IsOptional, IsUUID, Max, Min } from 'class-validator';
import { Transform } from 'class-transformer';

export const RANGE_SECONDS = { '1h': 3600, '6h': 21600, '24h': 86400, '7d': 604800 } as const;
export type RangeKey = keyof typeof RANGE_SECONDS;
export const RANGE_KEYS = Object.keys(RANGE_SECONDS) as RangeKey[];

export class MetricsQueryDto {
  /** Time window ending now */
  @IsOptional()
  @IsIn(RANGE_KEYS)
  range: RangeKey = '24h';

  /** Maximum number of aggregated points returned (the window is split into equal buckets) */
  @IsOptional()
  @Transform(({ value }) => Number(value))
  @IsInt()
  @Min(10)
  @Max(240)
  points: number = 60;
}

export class OverviewQueryDto {
  @IsOptional()
  @IsUUID()
  projectId?: string;
}

export class MetricPoint {
  /** Start of the bucket (ISO date) */
  time: string;
  cpu: number | null;
  memory: number | null;
  storage: number | null;
  /** Percentage of samples where the server was reachable */
  availability: number | null;
  responseTimeMs: number | null;
}

export class MetricHistoryResponse {
  serverId: string;
  range: RangeKey;
  bucketSeconds: number;
  /** Always "SIMULATED" for now: values are generated, not measured */
  source: string;
  points: MetricPoint[];
}

/** A named class, not an inline type: Swagger cannot describe a property typed as Other['property'] and stops at boot. */
export class LatestReading {
  cpuUsage: number;
  memoryUsage: number;
  storageUsage: number;
  isAvailable: boolean;
  responseTimeMs: number | null;
  recordedAt: Date;
  source: string;
}

export class LatestMetricResponse {
  server: { id: string; name: string; status: string };
  latest: LatestReading | null;
  /** Reachability over the last 24h, in percent (null when there is no sample) */
  availability24h: number | null;
}

export class OverviewEntry {
  serverId: string;
  name: string;
  status: string;
  environment: string;
  project: string;
  latest: LatestReading | null;
  availability24h: number | null;
}
