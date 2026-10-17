import { Controller, Get, HttpCode, Post, Query } from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiConflictResponse,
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
import { AlertsService } from './alerts.service.js';
import { AlertResponse, ListAlertsQueryDto } from './dto/alert.dto.js';

@ApiTags('Alerts')
@ApiBearerAuth()
@ApiForbiddenResponse({ description: 'Role not allowed' })
@ApiNotFoundResponse({ description: 'Not found or not visible to me' })
@Controller('alerts')
export class AlertsController {
  constructor(private readonly alerts: AlertsService) {}

  @Get()
  @ApiOperation({ summary: 'Alert history with filters (status, severity, server, project, search)' })
  @ApiPaginatedResponse(AlertResponse)
  list(@CurrentUser() user: AuthUser, @Query() q: ListAlertsQueryDto) {
    return this.alerts.list(user, q);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get an alert' })
  @ApiOkResponse({ type: AlertResponse })
  get(@CurrentUser() user: AuthUser, @IdParam() id: string) {
    return this.alerts.get(user, id);
  }

  @Post(':id/acknowledge')
  @HttpCode(200)
  @Roles('ADMIN', 'DEVOPS')
  @ApiOperation({ summary: 'Acknowledge an OPEN alert (ADMIN, DEVOPS)' })
  @ApiOkResponse({ type: AlertResponse })
  @ApiConflictResponse({ description: 'Alert is not OPEN' })
  acknowledge(@CurrentUser() user: AuthUser, @IdParam() id: string) {
    return this.alerts.acknowledge(user, id);
  }

  @Post(':id/resolve')
  @HttpCode(200)
  @Roles('ADMIN', 'DEVOPS')
  @ApiOperation({ summary: 'Manually resolve an alert (ADMIN, DEVOPS)' })
  @ApiOkResponse({ type: AlertResponse })
  @ApiConflictResponse({ description: 'Alert already resolved' })
  resolve(@CurrentUser() user: AuthUser, @IdParam() id: string) {
    return this.alerts.resolve(user, id);
  }
}
