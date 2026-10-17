import { Body, Controller, Delete, Get, HttpCode, Patch, Post, Query } from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiConflictResponse,
  ApiCreatedResponse,
  ApiForbiddenResponse,
  ApiNoContentResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { CurrentUser } from '../common/decorators/current-user.decorator.js';
import { IdParam } from '../common/decorators/id-param.decorator.js';
import { Roles } from '../common/decorators/roles.decorator.js';
import { ApiPaginatedResponse } from '../common/pagination.js';
import type { AuthUser } from '../common/types.js';
import {
  AddMemberDto,
  CreateTeamDto,
  ListTeamsQueryDto,
  TeamDetailResponse,
  TeamMemberResponse,
  TeamResponse,
  UpdateMemberDto,
  UpdateTeamDto,
} from './dto/team.dto.js';
import { TeamsService } from './teams.service.js';

@ApiTags('Teams')
@ApiBearerAuth()
@ApiForbiddenResponse({ description: 'Role not allowed' })
@Controller('teams')
export class TeamsController {
  constructor(private readonly teams: TeamsService) {}

  @Get()
  @ApiOperation({ summary: 'List teams (ADMIN: all, others: teams they belong to)' })
  @ApiPaginatedResponse(TeamResponse)
  list(@CurrentUser() user: AuthUser, @Query() q: ListTeamsQueryDto) {
    return this.teams.list(user, q);
  }

  @Post()
  @Roles('ADMIN')
  @ApiOperation({ summary: 'Create a team (ADMIN)' })
  @ApiCreatedResponse({ type: TeamResponse })
  @ApiConflictResponse({ description: 'Team name already used' })
  create(@Body() dto: CreateTeamDto) {
    return this.teams.create(dto);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Team details with its members' })
  @ApiOkResponse({ type: TeamDetailResponse })
  @ApiNotFoundResponse({ description: 'Team not found or not visible' })
  get(@CurrentUser() user: AuthUser, @IdParam() id: string) {
    return this.teams.get(user, id);
  }

  @Patch(':id')
  @Roles('ADMIN')
  @ApiOperation({ summary: 'Update a team (ADMIN)' })
  @ApiOkResponse({ type: TeamResponse })
  update(@IdParam() id: string, @Body() dto: UpdateTeamDto) {
    return this.teams.update(id, dto);
  }

  @Delete(':id')
  @Roles('ADMIN')
  @HttpCode(204)
  @ApiOperation({ summary: 'Delete a team (ADMIN). Its projects are kept, unlinked from the team.' })
  @ApiNoContentResponse({ description: 'Team deleted' })
  remove(@IdParam() id: string) {
    return this.teams.remove(id);
  }

  @Post(':id/members')
  @Roles('ADMIN')
  @ApiOperation({ summary: 'Add a user to a team (ADMIN)' })
  @ApiCreatedResponse({ type: TeamMemberResponse })
  @ApiConflictResponse({ description: 'Already a member' })
  addMember(@IdParam() id: string, @Body() dto: AddMemberDto) {
    return this.teams.addMember(id, dto);
  }

  @Patch(':id/members/:userId')
  @Roles('ADMIN')
  @ApiOperation({ summary: 'Change a member team role (ADMIN)' })
  @ApiOkResponse({ type: TeamMemberResponse })
  updateMember(@IdParam() id: string, @IdParam('userId') userId: string, @Body() dto: UpdateMemberDto) {
    return this.teams.updateMember(id, userId, dto);
  }

  @Delete(':id/members/:userId')
  @Roles('ADMIN')
  @HttpCode(204)
  @ApiOperation({ summary: 'Remove a member from a team (ADMIN)' })
  @ApiNoContentResponse({ description: 'Member removed' })
  removeMember(@IdParam() id: string, @IdParam('userId') userId: string) {
    return this.teams.removeMember(id, userId);
  }
}
