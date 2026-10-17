import { PartialType } from '@nestjs/swagger';
import { IsEnum, IsOptional, IsString, IsUUID, MaxLength, MinLength } from 'class-validator';
import { PageQueryDto } from '../../common/dto/page-query.dto.js';
import { TeamRole } from '../../generated/prisma/client.js';

export class TeamMemberResponse {
  id: string;
  userId: string;
  role: TeamRole;
  joinedAt: Date;
  user: { id: string; name: string; email: string; role: string };
}

export class TeamResponse {
  id: string;
  name: string;
  description: string | null;
  createdAt: Date;
  updatedAt: Date;
  _count: { memberships: number; projects: number };
}

export class TeamDetailResponse extends TeamResponse {
  memberships: TeamMemberResponse[];
}

export class CreateTeamDto {
  /** Unique team name */
  @IsString()
  @MinLength(2)
  @MaxLength(80)
  name: string;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  description?: string;
}

export class UpdateTeamDto extends PartialType(CreateTeamDto) {}

export class ListTeamsQueryDto extends PageQueryDto {}

export class AddMemberDto {
  @IsUUID()
  userId: string;

  @IsOptional()
  @IsEnum(TeamRole)
  role?: TeamRole;
}

export class UpdateMemberDto {
  @IsEnum(TeamRole)
  role: TeamRole;
}
