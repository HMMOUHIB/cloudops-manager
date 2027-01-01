import { Module } from '@nestjs/common';
import { AlertEvaluator } from './alert-evaluator.service.js';
import { MetricsProvider, SimulatedMetricsProvider } from './metrics.provider.js';
import { MonitoringController } from './monitoring.controller.js';
import { MonitoringEngine } from './monitoring.engine.js';
import { MonitoringService } from './monitoring.service.js';

@Module({
  controllers: [MonitoringController],
  providers: [
    MonitoringService,
    MonitoringEngine,
    AlertEvaluator,
    // swap this provider to plug a real monitoring adapter later
    { provide: MetricsProvider, useClass: SimulatedMetricsProvider },
  ],
  exports: [MonitoringService],
})
export class MonitoringModule {}
