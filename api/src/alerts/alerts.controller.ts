import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { Roles } from '../auth/decorators/roles.decorator';
import { UserRole } from '../users/entities/user.entity';
import { AlertRulesService } from './alert-rules.service';
import { AlertsService } from './alerts.service';
import { AlertQueryDto } from './dto/alert-query.dto';
import { CreateAlertRuleDto } from './dto/create-alert-rule.dto';
import { UpdateAlertRuleDto } from './dto/update-alert-rule.dto';

@Controller()
export class AlertsController {
  constructor(
    private readonly alertsService: AlertsService,
    private readonly rulesService: AlertRulesService,
  ) {}

  @Get('alerts')
  findAlerts(@Query() query: AlertQueryDto) {
    return this.alertsService.findAll(query);
  }

  @Get('alert-rules')
  findRules() {
    return this.rulesService.findAll();
  }

  @Roles(UserRole.ADMIN, UserRole.DEVOPS)
  @Post('alert-rules')
  createRule(@Body() dto: CreateAlertRuleDto) {
    return this.rulesService.create(dto);
  }

  @Roles(UserRole.ADMIN, UserRole.DEVOPS)
  @Patch('alert-rules/:id')
  updateRule(@Param('id', ParseUUIDPipe) id: string, @Body() dto: UpdateAlertRuleDto) {
    return this.rulesService.update(id, dto);
  }

  @Roles(UserRole.ADMIN, UserRole.DEVOPS)
  @Delete('alert-rules/:id')
  @HttpCode(204)
  removeRule(@Param('id', ParseUUIDPipe) id: string) {
    return this.rulesService.remove(id);
  }
}
