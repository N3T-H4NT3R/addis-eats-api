import { Injectable, Logger, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { monitorEventLoopDelay } from 'node:perf_hooks';

@Injectable()
export class EventLoopLagService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(EventLoopLagService.name);
  private readonly histogram = monitorEventLoopDelay({ resolution: 20 });
  private interval?: NodeJS.Timeout;

  onModuleInit(): void {
    this.histogram.enable();
    this.interval = setInterval(() => {
      this.logger.log({
        event: 'event_loop_lag',
        meanMs: Number((this.histogram.mean / 1e6).toFixed(2)),
        maxMs: Number((this.histogram.max / 1e6).toFixed(2)),
        p99Ms: Number((this.histogram.percentile(99) / 1e6).toFixed(2)),
      });
      this.histogram.reset();
    }, 10_000);
    this.interval.unref();
  }

  onModuleDestroy(): void {
    if (this.interval) clearInterval(this.interval);
    this.histogram.disable();
  }
}
