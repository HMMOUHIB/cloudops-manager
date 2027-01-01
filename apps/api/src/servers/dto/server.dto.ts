import { OmitType, PartialType } from '@nestjs/swagger';
import { IsEnum, IsInt, IsIP, IsOptional, IsString, IsUUID, Max, MaxLength, Min, MinLength } from 'class-validator';
import { PageQueryDto } from '../../common/dto/page-query.dto.js';
import { CloudProvider, ServerStatus, SimulationProfile } from '../../generated/prisma/client.js';

export class LatestMetric {
  cpuUsage: number;
  memoryUsage: number;
  storageUsage: number;
  isAvailable: boolean;
  responseTimeMs: number | null;
  recordedAt: Date;
}

export class ServerResponse {
  id: string;
  environmentId: string;
  name: string;
  provider: CloudProvider;
  region: string;
  cpuCores: number;
  ramMb: number;
  storageGb: number;
  ipAddress: string;
  status: ServerStatus;
  /** Simulation-only: scenario played by the simulated monitoring engine */
  simulationProfile: SimulationProfile;
  createdAt: Date;
  updatedAt: Date;
  environment: { id: string; name: string; type: string; project: { id: string; name: string } };
  _count: { applications: number };
  latestMetric: LatestMetric | null;
}

export class CreateServerDto {
  @IsUUID()
  environmentId: string;

  /** Unique inside its environment, e.g. "web-01" */
  @IsString()
  @MinLength(2)
  @MaxLength(80)
  name: string;

  @IsEnum(CloudProvider)
  provider: CloudProvider;

  /** e.g. eu-west-3 */
  @IsString()
  @MinLength(2)
  @MaxLength(40)
  region: string;

  @IsInt()
  @Min(1)
  @Max(512)
  cpuCores: number;

  /** RAM in MB */
  @IsInt()
  @Min(128)
  @Max(4194304)
  ramMb: number;

  /** Storage in GB */
  @IsInt()
  @Min(1)
  @Max(1000000)
  storageGb: number;

  @IsIP()
  ipAddress: string;

  /** Recomputed by monitoring, except MAINTENANCE which pauses sampling */
  @IsOptional()
  @IsEnum(ServerStatus)
  status?: ServerStatus;

  @IsOptional()
  @IsEnum(SimulationProfile)
  simulationProfile?: SimulationProfile;
}

/** A server cannot move to another environment after creation. */
export class UpdateServerDto extends PartialType(OmitType(CreateServerDto, ['environmentId'] as const)) {}

export class ListServersQueryDto extends PageQueryDto {
  @IsOptional()
  @IsUUID()
  projectId?: string;

  @IsOptional()
  @IsUUID()
  environmentId?: string;

  @IsOptional()
  @IsEnum(ServerStatus)
  status?: ServerStatus;

  @IsOptional()
  @IsEnum(CloudProvider)
  provider?: CloudProvider;

  @IsOptional()
  @IsString()
  @MaxLength(40)
  region?: string;
}
