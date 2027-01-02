import { Type } from 'class-transformer';
import { IsInt, IsUUID, Max, Min } from 'class-validator';

export class MetricQueryDto {
  @IsUUID()
  serverId: string;

  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(168)
  hours: number = 1;
}
