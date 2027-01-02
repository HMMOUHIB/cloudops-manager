import { IsEnum, IsInt, IsIP, IsOptional, IsString, IsUUID, Max, Min, MinLength } from 'class-validator';
import { CloudProvider, ServerStatus } from '../entities/server.entity';

export class CreateServerDto {
  @IsString()
  @MinLength(2)
  name: string;

  @IsEnum(CloudProvider)
  provider: CloudProvider;

  @IsString()
  @MinLength(2)
  region: string;

  @IsInt()
  @Min(1)
  @Max(256)
  cpuCores: number;

  @IsInt()
  @Min(1)
  @Max(4096)
  ramGb: number;

  @IsInt()
  @Min(1)
  storageGb: number;

  @IsIP()
  ipAddress: string;

  @IsOptional()
  @IsEnum(ServerStatus)
  status?: ServerStatus;

  @IsUUID()
  environmentId: string;
}
