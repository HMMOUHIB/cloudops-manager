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
import { CreateServerDto, ListServersQueryDto, ServerResponse, UpdateServerDto } from './dto/server.dto.js';
import { ServersService } from './servers.service.js';

@ApiTags('Servers')
@ApiBearerAuth()
@ApiForbiddenResponse({ description: 'Role not allowed' })
@Controller('servers')
export class ServersController {
  constructor(private readonly servers: ServersService) {}

  @Get()
  @ApiOperation({ summary: 'List servers (filters: project, environment, status, provider, region, search)' })
  @ApiPaginatedResponse(ServerResponse)
  list(@CurrentUser() user: AuthUser, @Query() q: ListServersQueryDto) {
    return this.servers.list(user, q);
  }

  @Post()
  @Roles('ADMIN', 'DEVOPS')
  @ApiOperation({ summary: 'Register a VPS / VM in an environment I can access (ADMIN, DEVOPS)' })
  @ApiCreatedResponse({ type: ServerResponse })
  @ApiConflictResponse({ description: 'Name already used in this environment' })
  create(@CurrentUser() user: AuthUser, @Body() dto: CreateServerDto) {
    return this.servers.create(user, dto);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get a server with its latest metric sample' })
  @ApiOkResponse({ type: ServerResponse })
  @ApiNotFoundResponse({ description: 'Not found or not visible to me' })
  get(@CurrentUser() user: AuthUser, @IdParam() id: string) {
    return this.servers.get(user, id);
  }

  @Patch(':id')
  @Roles('ADMIN', 'DEVOPS')
  @ApiOperation({ summary: 'Update a server, including its status (ADMIN, DEVOPS)' })
  @ApiOkResponse({ type: ServerResponse })
  update(@CurrentUser() user: AuthUser, @IdParam() id: string, @Body() dto: UpdateServerDto) {
    return this.servers.update(user, id, dto);
  }

  @Delete(':id')
  @Roles('ADMIN', 'DEVOPS')
  @HttpCode(204)
  @ApiOperation({ summary: 'Delete a server with its applications and metrics (ADMIN, DEVOPS)' })
  @ApiNoContentResponse({ description: 'Server deleted' })
  remove(@CurrentUser() user: AuthUser, @IdParam() id: string) {
    return this.servers.remove(user, id);
  }
}
