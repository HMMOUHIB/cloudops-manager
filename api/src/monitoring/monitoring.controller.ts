import { Body, Controller, Get, HttpCode, Post, Query } from '@nestjs/common';
import { Roles } from '../auth/decorators/roles.decorator';
import { UserRole } from '../users/entities/user.entity';
import { MetricQueryDto } from './dto/metric-query.dto';
import { RecordMetricDto } from './dto/record-metric.dto';
import { MonitoringService } from './monitoring.service';

@Controller('metrics')
export class MonitoringController {
  constructor(private readonly monitoringService: MonitoringService) {}

  @Get()
  history(@Query() query: MetricQueryDto) {
    return this.monitoringService.history(query);
  }

  @Roles(UserRole.ADMIN, UserRole.DEVOPS)
  @Post()
  record(@Body() dto: RecordMetricDto) {
    return this.monitoringService.record(dto);
  }

  @Roles(UserRole.ADMIN, UserRole.DEVOPS)
  @Post('collect')
  @HttpCode(200)
  collect() {
    return this.monitoringService.collect();
  }
}
