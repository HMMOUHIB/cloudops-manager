import { Injectable, Logger, type OnApplicationBootstrap, type OnModuleDestroy } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { MonitoringService } from './monitoring.service.js';

/**
 * The single periodic job of the application. One timer, guarded against overlapping cycles, started only
 * when MONITORING_INTERVAL_SECONDS > 0 and never under test. Run ONE API replica (documented limitation).
 */
@Injectable()
export class MonitoringEngine implements OnApplicationBootstrap, OnModuleDestroy {
  private readonly logger = new Logger(MonitoringEngine.name);
  private timer?: NodeJS.Timeout;
  private running = false;
  private lastPurge = 0;
  readonly intervalSeconds: number;

  constructor(
    private readonly monitoring: MonitoringService,
    private readonly config: ConfigService,
  ) {
    this.intervalSeconds = Number(config.get('MONITORING_INTERVAL_SECONDS', 30));
  }

  get enabled() {
    return this.timer !== undefined;
  }

  onApplicationBootstrap() {
    if (!(this.intervalSeconds > 0) || process.env.NODE_ENV === 'test') return;
    this.timer = setInterval(() => void this.tick(), this.intervalSeconds * 1000);
    this.timer.unref();
    this.logger.log(`Simulated monitoring engine started (every ${this.intervalSeconds}s)`);
  }

  onModuleDestroy() {
    if (this.timer) clearInterval(this.timer);
  }

  async tick() {
    if (this.running) return; // previous cycle still running: skip instead of piling up
    this.running = true;
    try {
      await this.monitoring.collectAll();
      if (Date.now() - this.lastPurge > 3_600_000) {
        this.lastPurge = Date.now();
        const days = Number(this.config.get('METRICS_RETENTION_DAYS', 14));
        const removed = await this.monitoring.purgeOlderThan(days);
        if (removed > 0) this.logger.log(`Purged ${removed} metric rows older than ${days} days`);
      }
    } catch (error) {
      this.logger.error(`Engine cycle failed: ${error instanceof Error ? error.message : error}`);
    } finally {
      this.running = false;
    }
  }
}
