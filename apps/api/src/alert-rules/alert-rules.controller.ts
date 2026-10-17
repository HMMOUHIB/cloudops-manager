import { Body, Controller, Delete, Get, HttpCode, Patch, Post, Query } from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiBearerAuth,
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
import { AlertRulesService } from './alert-rules.service.js';
import {
  AlertRuleResponse,
  CreateAlertRuleDto,
  ListAlertRulesQueryDto,
  UpdateAlertRuleDto,
} from './dto/alert-rule.dto.js';

@ApiTags('Alert rules')
@ApiBearerAuth()
@ApiForbiddenResponse({ description: 'Role not allowed' })
@Controller('alert-rules')
export class AlertRulesController {
  constructor(private readonly rules: AlertRulesService) {}

  @Get()
  @ApiOperation({ summary: 'List alert rules (configurable thresholds) of the projects visible to me' })
  @ApiPaginatedResponse(AlertRuleResponse)
  list(@CurrentUser() user: AuthUser, @Query() q: ListAlertRulesQueryDto) {
    return this.rules.list(user, q);
  }

  @Post()
  @Roles('ADMIN', 'DEVOPS')
  @ApiOperation({ summary: 'Create an alert rule on a project or one of its servers (ADMIN, DEVOPS)' })
  @ApiCreatedResponse({ type: AlertRuleResponse })
  @ApiBadRequestResponse({ description: 'Server does not belong to the project' })
  create(@CurrentUser() user: AuthUser, @Body() dto: CreateAlertRuleDto) {
    return this.rules.create(user, dto);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get an alert rule' })
  @ApiOkResponse({ type: AlertRuleResponse })
  @ApiNotFoundResponse({ description: 'Not found or not visible to me' })
  get(@CurrentUser() user: AuthUser, @IdParam() id: string) {
    return this.rules.get(user, id);
  }

  @Patch(':id')
  @Roles('ADMIN', 'DEVOPS')
  @ApiOperation({ summary: 'Update threshold / severity / enabled flag of a rule (ADMIN, DEVOPS)' })
  @ApiOkResponse({ type: AlertRuleResponse })
  update(@CurrentUser() user: AuthUser, @IdParam() id: string, @Body() dto: UpdateAlertRuleDto) {
    return this.rules.update(user, id, dto);
  }

  @Delete(':id')
  @Roles('ADMIN', 'DEVOPS')
  @HttpCode(204)
  @ApiOperation({ summary: 'Delete an alert rule and its alerts (ADMIN, DEVOPS)' })
  @ApiNoContentResponse({ description: 'Rule deleted' })
  remove(@CurrentUser() user: AuthUser, @IdParam() id: string) {
    return this.rules.remove(user, id);
  }
}
