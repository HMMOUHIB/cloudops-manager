import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Alert } from '../alerts/entities/alert.entity';
import { Application } from '../applications/entities/application.entity';
import { Incident } from '../incidents/entities/incident.entity';
import { Metric } from '../monitoring/entities/metric.entity';
import { Project } from '../projects/entities/project.entity';
import { Server } from '../servers/entities/server.entity';
import { DashboardController } from './dashboard.controller';
import { DashboardService } from './dashboard.service';

@Module({
  imports: [TypeOrmModule.forFeature([Project, Server, Application, Alert, Incident, Metric])],
  controllers: [DashboardController],
  providers: [DashboardService],
})
export class DashboardModule {}
