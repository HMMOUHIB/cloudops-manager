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
import { ApplicationsService } from './applications.service.js';
import {
  ApplicationResponse,
  CreateApplicationDto,
  ListApplicationsQueryDto,
  UpdateApplicationDto,
} from './dto/application.dto.js';

@ApiTags('Applications')
@ApiBearerAuth()
@ApiForbiddenResponse({ description: 'Role not allowed' })
@Controller('applications')
export class ApplicationsController {
  constructor(private readonly applications: ApplicationsService) {}

  @Get()
  @ApiOperation({ summary: 'List applications (filters: project, environment, server, status, search)' })
  @ApiPaginatedResponse(ApplicationResponse)
  list(@CurrentUser() user: AuthUser, @Query() q: ListApplicationsQueryDto) {
    return this.applications.list(user, q);
  }

  @Post()
  @Roles('ADMIN', 'DEVOPS')
  @ApiOperation({ summary: 'Deploy / register an application on a server I can access (ADMIN, DEVOPS)' })
  @ApiCreatedResponse({ type: ApplicationResponse })
  @ApiConflictResponse({ description: 'Name already used on this server' })
  create(@CurrentUser() user: AuthUser, @Body() dto: CreateApplicationDto) {
    return this.applications.create(user, dto);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get an application' })
  @ApiOkResponse({ type: ApplicationResponse })
  @ApiNotFoundResponse({ description: 'Not found or not visible to me' })
  get(@CurrentUser() user: AuthUser, @IdParam() id: string) {
    return this.applications.get(user, id);
  }

  @Patch(':id')
  @Roles('ADMIN', 'DEVOPS')
  @ApiOperation({ summary: 'Update version / status / port (ADMIN, DEVOPS)' })
  @ApiOkResponse({ type: ApplicationResponse })
  update(@CurrentUser() user: AuthUser, @IdParam() id: string, @Body() dto: UpdateApplicationDto) {
    return this.applications.update(user, id, dto);
  }

  @Delete(':id')
  @Roles('ADMIN', 'DEVOPS')
  @HttpCode(204)
  @ApiOperation({ summary: 'Remove an application (ADMIN, DEVOPS)' })
  @ApiNoContentResponse({ description: 'Application removed' })
  remove(@CurrentUser() user: AuthUser, @IdParam() id: string) {
    return this.applications.remove(user, id);
  }
}
