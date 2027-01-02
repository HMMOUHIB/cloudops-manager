import { IsBoolean, IsNumber, IsUUID, Max, Min } from 'class-validator';

export class RecordMetricDto {
  @IsUUID()
  serverId: string;

  @IsNumber()
  @Min(0)
  @Max(100)
  cpu: number;

  @IsNumber()
  @Min(0)
  @Max(100)
  memory: number;

  @IsBoolean()
  available: boolean;
}
