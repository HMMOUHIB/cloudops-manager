import { IsEnum, IsOptional, IsString, IsUUID, MinLength } from 'class-validator';
import { ApplicationStatus } from '../entities/application.entity';

export class CreateApplicationDto {
  @IsString()
  @MinLength(2)
  name: string;

  @IsString()
  version: string;

  @IsOptional()
  @IsEnum(ApplicationStatus)
  status?: ApplicationStatus;

  @IsUUID()
  serverId: string;
}
