import { Injectable, Logger } from '@nestjs/common';
import { Interval } from '@nestjs/schedule';
import { InjectRepository } from '@nestjs/typeorm';
import { MoreThanOrEqual, Not, Repository } from 'typeorm';
import { AlertsService } from '../alerts/alerts.service';
import { Server, ServerStatus } from '../servers/entities/server.entity';
import { ServersService } from '../servers/servers.service';
import { MetricQueryDto } from './dto/metric-query.dto';
import { RecordMetricDto } from './dto/record-metric.dto';
import { Metric } from './entities/metric.entity';
import { nextSample } from './simulator';

@Injectable()
export class MonitoringService {
  private readonly logger = new Logger(MonitoringService.name);

  constructor(
    @InjectRepository(Metric)
    private readonly metricsRepository: Repository<Metric>,
    @InjectRepository(Server)
    private readonly serversRepository: Repository<Server>,
    private readonly serversService: ServersService,
    private readonly alertsService: AlertsService,
  ) {}

  @Interval(30_000)
  async collect() {
    const servers = await this.serversRepository.findBy({ status: Not(ServerStatus.MAINTENANCE) });
    for (const server of servers) {
      const previous = await this.metricsRepository.findOne({
        where: { serverId: server.id },
        order: { createdAt: 'DESC' },
      });
      await this.record({ serverId: server.id, ...nextSample(previous) });
    }
    this.logger.log(`${servers.length} server(s) sampled`);
    return { sampled: servers.length };
  }

  async record(dto: RecordMetricDto): Promise<Metric> {
    await this.serversService.findOne(dto.serverId);
    const metric = await this.metricsRepository.save(this.metricsRepository.create(dto));
    await this.alertsService.evaluate(dto);
    return metric;
  }

  async history({ serverId, hours }: MetricQueryDto) {
    await this.serversService.findOne(serverId);
    const since = new Date(Date.now() - hours * 3_600_000);
    const items = await this.metricsRepository.find({
      where: { serverId, createdAt: MoreThanOrEqual(since) },
      order: { createdAt: 'ASC' },
    });

    const average = (values: number[]) =>
      values.length ? Math.round((values.reduce((a, b) => a + b, 0) / values.length) * 10) / 10 : null;

    return {
      items,
      averageCpu: average(items.map((m) => m.cpu)),
      averageMemory: average(items.map((m) => m.memory)),
      availability: average(items.map((m) => (m.available ? 100 : 0))),
    };
  }
}
