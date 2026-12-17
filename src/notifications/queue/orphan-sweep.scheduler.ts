import { Injectable, Logger } from '@nestjs/common';
import { Cron } from '@nestjs/schedule';
import { NotificationsQueueProducer } from './notifications-queue.producer';

@Injectable()
export class OrphanSweepScheduler {
  private readonly logger = new Logger(OrphanSweepScheduler.name);

  constructor(private readonly jobs: NotificationsQueueProducer) {}

  @Cron('0 0 * * 0', { timeZone: 'Africa/Addis_Ababa' })
  async enqueueWeeklySweep(): Promise<void> {
    const scheduledFor = new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Africa/Addis_Ababa',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).format(new Date());
    const job = await this.jobs.enqueueOrphanSweep(scheduledFor);
    this.logger.log(`Queued orphan sweep job ${job.id}`);
  }
}
