import { Injectable } from '@nestjs/common';
import { type Sample, type SimServer, simulateSample } from './metric-simulator.js';

/**
 * Source of metric samples. Today the only implementation is simulated; a real adapter (agent, Prometheus,
 * cloud API...) can be provided under the same token without touching the rest of the monitoring module.
 */
export abstract class MetricsProvider {
  /** Label stored in Metric.source so the UI can be honest about where data comes from. */
  abstract readonly source: string;
  abstract sample(server: SimServer, at: Date): Promise<Sample> | Sample;
}

@Injectable()
export class SimulatedMetricsProvider extends MetricsProvider {
  readonly source = 'SIMULATED';

  sample(server: SimServer, at: Date): Sample {
    return simulateSample(server, at);
  }
}
