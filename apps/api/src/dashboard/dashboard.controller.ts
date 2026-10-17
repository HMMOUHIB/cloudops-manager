import { Controller, Get, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../common/decorators/current-user.decorator.js';
import type { AuthUser } from '../common/types.js';
import { DashboardService } from './dashboard.service.js';
import { ActivityQueryDto, DashboardQueryDto, DashboardSummaryResponse } from './dto/dashboard.dto.js';

@ApiTags('Dashboard')
@ApiBearerAuth()
@Controller('dashboard')
export class DashboardController {
  constructor(private readonly dashboard: DashboardService) {}

  @Get('summary')
  @ApiOperation({ summary: 'Counters: projects, servers by status, applications, active alerts, availability, averages' })
  @ApiOkResponse({ type: DashboardSummaryResponse })
  summary(@CurrentUser() user: AuthUser, @Query() q: DashboardQueryDto) {
    return this.dashboard.summary(user, q.range, q.projectId);
  }

  @Get('trends')
  @ApiOperation({ summary: 'CPU / memory / availability trend over the selected range (fleet average per bucket)' })
  trends(@CurrentUser() user: AuthUser, @Query() q: DashboardQueryDto) {
    return this.dashboard.trends(user, q.range, q.projectId);
  }

  @Get('fleet')
  @ApiOperation({ summary: 'Per-server availability strips over the range (fleet heartbeat board)' })
  fleet(@CurrentUser() user: AuthUser, @Query() q: DashboardQueryDto) {
    return this.dashboard.fleet(user, q.range, q.projectId);
  }

  @Get('activity')
  @ApiOperation({ summary: 'Recent operational activity feed' })
  activity(@CurrentUser() user: AuthUser, @Query() q: ActivityQueryDto) {
    return this.dashboard.activity(user, q.limit);
  }
}
