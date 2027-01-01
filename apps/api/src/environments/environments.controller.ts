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
  CreateEnvironmentDto,
  EnvironmentResponse,
  ListEnvironmentsQueryDto,
  UpdateEnvironmentDto,
} from './dto/environment.dto.js';
import { EnvironmentsService } from './environments.service.js';

@ApiTags('Environments')
@ApiBearerAuth()
@ApiForbiddenResponse({ description: 'Role not allowed' })
@Controller('environments')
export class EnvironmentsController {
  constructor(private readonly environments: EnvironmentsService) {}

  @Get()
  @ApiOperation({ summary: 'List environments of the projects visible to me' })
  @ApiPaginatedResponse(EnvironmentResponse)
  list(@CurrentUser() user: AuthUser, @Query() q: ListEnvironmentsQueryDto) {
    return this.environments.list(user, q);
  }

  @Post()
  @Roles('ADMIN', 'DEVOPS')
  @ApiOperation({ summary: 'Create an environment in a project I can access (ADMIN, DEVOPS)' })
  @ApiCreatedResponse({ type: EnvironmentResponse })
  @ApiConflictResponse({ description: 'Name already used in this project' })
  create(@CurrentUser() user: AuthUser, @Body() dto: CreateEnvironmentDto) {
    return this.environments.create(user, dto);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get an environment' })
  @ApiOkResponse({ type: EnvironmentResponse })
  @ApiNotFoundResponse({ description: 'Not found or not visible to me' })
  get(@CurrentUser() user: AuthUser, @IdParam() id: string) {
    return this.environments.get(user, id);
  }

  @Patch(':id')
  @Roles('ADMIN', 'DEVOPS')
  @ApiOperation({ summary: 'Update an environment (ADMIN, DEVOPS)' })
  @ApiOkResponse({ type: EnvironmentResponse })
  update(@CurrentUser() user: AuthUser, @IdParam() id: string, @Body() dto: UpdateEnvironmentDto) {
    return this.environments.update(user, id, dto);
  }

  @Delete(':id')
  @Roles('ADMIN', 'DEVOPS')
  @HttpCode(204)
  @ApiOperation({ summary: 'Delete an environment and its servers (ADMIN, DEVOPS)' })
  @ApiNoContentResponse({ description: 'Environment deleted' })
  remove(@CurrentUser() user: AuthUser, @IdParam() id: string) {
    return this.environments.remove(user, id);
  }
}
