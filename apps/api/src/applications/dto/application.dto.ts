import { OmitType, PartialType } from '@nestjs/swagger';
import { IsEnum, IsInt, IsOptional, IsString, IsUUID, Matches, Max, MaxLength, Min, MinLength } from 'class-validator';
import { PageQueryDto } from '../../common/dto/page-query.dto.js';
import { ApplicationStatus } from '../../generated/prisma/client.js';

export class ApplicationResponse {
  id: string;
  serverId: string;
  name: string;
  version: string;
  status: ApplicationStatus;
  port: number | null;
  createdAt: Date;
  updatedAt: Date;
  server: {
    id: string;
    name: string;
    environment: { id: string; name: string; type: string; project: { id: string; name: string } };
  };
}

export class CreateApplicationDto {
  @IsUUID()
  serverId: string;

  /** Unique on its server */
  @IsString()
  @MinLength(2)
  @MaxLength(80)
  name: string;

  /** e.g. 1.4.2 or 2024.10-rc1 */
  @Matches(/^[0-9A-Za-z][0-9A-Za-z.+_-]{0,39}$/, { message: 'version must look like 1.4.2 (letters, digits, . + _ -)' })
  version: string;

  @IsOptional()
  @IsEnum(ApplicationStatus)
  status?: ApplicationStatus;

  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(65535)
  port?: number;
}

/** An application cannot move to another server after creation. */
export class UpdateApplicationDto extends PartialType(OmitType(CreateApplicationDto, ['serverId'] as const)) {}

export class ListApplicationsQueryDto extends PageQueryDto {
  @IsOptional()
  @IsUUID()
  serverId?: string;

  @IsOptional()
  @IsUUID()
  environmentId?: string;

  @IsOptional()
  @IsUUID()
  projectId?: string;

  @IsOptional()
  @IsEnum(ApplicationStatus)
  status?: ApplicationStatus;
}
