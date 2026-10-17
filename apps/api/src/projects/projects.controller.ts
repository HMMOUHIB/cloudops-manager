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
  AssignUserDto,
  CreateProjectDto,
  ListProjectsQueryDto,
  ProjectDetailResponse,
  ProjectResponse,
  UpdateProjectDto,
} from './dto/project.dto.js';
import { ProjectsService } from './projects.service.js';

@ApiTags('Projects')
@ApiBearerAuth()
@ApiForbiddenResponse({ description: 'Role not allowed' })
@Controller('projects')
export class ProjectsController {
  constructor(private readonly projects: ProjectsService) {}

  @Get()
  @ApiOperation({ summary: 'List the projects visible to me (assigned or through my teams) with filters' })
  @ApiPaginatedResponse(ProjectResponse)
  list(@CurrentUser() user: AuthUser, @Query() q: ListProjectsQueryDto) {
    return this.projects.list(user, q);
  }

  @Post()
  @Roles('ADMIN')
  @ApiOperation({ summary: 'Create a project (ADMIN)' })
  @ApiCreatedResponse({ type: ProjectResponse })
  @ApiConflictResponse({ description: 'Project name already used' })
  create(@CurrentUser() user: AuthUser, @Body() dto: CreateProjectDto) {
    return this.projects.create(user, dto);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Project details: environments and assigned users' })
  @ApiOkResponse({ type: ProjectDetailResponse })
  @ApiNotFoundResponse({ description: 'Project not found or not visible to me' })
  get(@CurrentUser() user: AuthUser, @IdParam() id: string) {
    return this.projects.get(user, id);
  }

  @Patch(':id')
  @Roles('ADMIN')
  @ApiOperation({ summary: 'Update a project (ADMIN)' })
  @ApiOkResponse({ type: ProjectResponse })
  update(@CurrentUser() user: AuthUser, @IdParam() id: string, @Body() dto: UpdateProjectDto) {
    return this.projects.update(user, id, dto);
  }

  @Delete(':id')
  @Roles('ADMIN')
  @HttpCode(204)
  @ApiOperation({ summary: 'Delete a project and everything it contains (ADMIN)' })
  @ApiNoContentResponse({ description: 'Project deleted' })
  remove(@CurrentUser() user: AuthUser, @IdParam() id: string) {
    return this.projects.remove(user, id);
  }

  @Post(':id/assignments')
  @Roles('ADMIN')
  @ApiOperation({ summary: 'Assign a user directly to a project (ADMIN)' })
  @ApiCreatedResponse({ description: 'Assignment created' })
  @ApiConflictResponse({ description: 'Already assigned' })
  assign(@CurrentUser() user: AuthUser, @IdParam() id: string, @Body() dto: AssignUserDto) {
    return this.projects.assign(user, id, dto);
  }

  @Delete(':id/assignments/:userId')
  @Roles('ADMIN')
  @HttpCode(204)
  @ApiOperation({ summary: 'Remove a direct user assignment (ADMIN)' })
  @ApiNoContentResponse({ description: 'Assignment removed' })
  unassign(@CurrentUser() user: AuthUser, @IdParam() id: string, @IdParam('userId') userId: string) {
    return this.projects.unassign(user, id, userId);
  }
}
