import { Body, Controller, Get, HttpCode, Patch, Post, Query } from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiConflictResponse,
  ApiCreatedResponse,
  ApiForbiddenResponse,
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
  AddCommentDto,
  ChangeStatusDto,
  CreateIncidentDto,
  IncidentDetailResponse,
  IncidentEventResponse,
  IncidentResponse,
  ListIncidentsQueryDto,
  UpdateIncidentDto,
} from './dto/incident.dto.js';
import { IncidentsService } from './incidents.service.js';

@ApiTags('Incidents')
@ApiBearerAuth()
@ApiForbiddenResponse({ description: 'Role not allowed' })
@ApiNotFoundResponse({ description: 'Not found or not visible to me' })
@Controller('incidents')
export class IncidentsController {
  constructor(private readonly incidents: IncidentsService) {}

  @Get()
  @ApiOperation({ summary: 'Incident history with filters (status, severity, project, server, assignee, search)' })
  @ApiPaginatedResponse(IncidentResponse)
  list(@CurrentUser() user: AuthUser, @Query() q: ListIncidentsQueryDto) {
    return this.incidents.list(user, q);
  }

  @Post()
  @Roles('ADMIN', 'DEVOPS')
  @ApiOperation({ summary: 'Open an incident manually (ADMIN, DEVOPS)' })
  @ApiCreatedResponse({ type: IncidentDetailResponse })
  create(@CurrentUser() user: AuthUser, @Body() dto: CreateIncidentDto) {
    return this.incidents.create(user, dto);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Incident details with timeline and linked alerts' })
  @ApiOkResponse({ type: IncidentDetailResponse })
  get(@CurrentUser() user: AuthUser, @IdParam() id: string) {
    return this.incidents.get(user, id);
  }

  @Patch(':id')
  @Roles('ADMIN', 'DEVOPS')
  @ApiOperation({ summary: 'Edit title / description / severity / assignee (ADMIN, DEVOPS)' })
  @ApiOkResponse({ type: IncidentDetailResponse })
  update(@CurrentUser() user: AuthUser, @IdParam() id: string, @Body() dto: UpdateIncidentDto) {
    return this.incidents.update(user, id, dto);
  }

  @Post(':id/status')
  @Roles('ADMIN', 'DEVOPS')
  @HttpCode(200)
  @ApiOperation({ summary: 'Move the incident through its lifecycle OPEN > INVESTIGATING > RESOLVED > CLOSED (ADMIN, DEVOPS)' })
  @ApiOkResponse({ type: IncidentDetailResponse })
  @ApiConflictResponse({ description: 'Transition not allowed from the current status' })
  changeStatus(@CurrentUser() user: AuthUser, @IdParam() id: string, @Body() dto: ChangeStatusDto) {
    return this.incidents.changeStatus(user, id, dto);
  }

  @Post(':id/comments')
  @Roles('ADMIN', 'DEVOPS')
  @ApiOperation({ summary: 'Add a comment to the incident timeline (ADMIN, DEVOPS)' })
  @ApiCreatedResponse({ type: IncidentEventResponse })
  addComment(@CurrentUser() user: AuthUser, @IdParam() id: string, @Body() dto: AddCommentDto) {
    return this.incidents.addComment(user, id, dto);
  }
}
