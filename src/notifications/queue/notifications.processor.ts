import { InjectQueue, OnWorkerEvent, Processor, WorkerHost } from '@nestjs/bullmq';
import { Logger } from '@nestjs/common';
import type { Job, Queue } from 'bullmq';
import { randomUUID } from 'node:crypto';
import { Inject } from '@nestjs/common';
import { NotificationsService } from '../notifications.service';
import { SupportMessagesService } from '../../support/support-messages.service';
import { NOTIFICATIONS_QUEUE, NOTIFICATION_JOB } from './notifications-queue.constants';
import type { NotificationJobData } from './notifications-queue.types';
import { NOTIFICATIONS_REDIS } from './notifications-queue.module';
import type Redis from 'ioredis';

@Processor(NOTIFICATIONS_QUEUE)
export class NotificationsProcessor extends WorkerHost {
  private readonly logger = new Logger(NotificationsProcessor.name);

  constructor(
    private readonly notifications: NotificationsService,
    private readonly supportMessages: SupportMessagesService,
    @InjectQueue(NOTIFICATIONS_QUEUE)
    private readonly queue: Queue<NotificationJobData>,
    @Inject(NOTIFICATIONS_REDIS) private readonly redis: Redis,
  ) {
    super();
  }

  async process(job: Job<NotificationJobData>): Promise<void> {
    switch (job.name) {
      case NOTIFICATION_JOB.ORDER_CONFIRMATION: {
        if (job.data.kind !== 'order-confirmation') throw new Error('Invalid order notification payload');
        const key = `order-confirmed:${job.data.order.id}`;
        const order = job.data.order;
        await this.once(key, () => this.notifications.sendOrderConfirmation(order));
        return;
      }
      case NOTIFICATION_JOB.ORDER_STATUS_CHANGED:
        if (job.data.kind !== 'order-status-changed') throw new Error('Invalid order status payload');
        this.logger.log(
          `Order status changed: id=${job.data.orderId} ${job.data.previousStatus}->${job.data.status}`,
        );
        return;
      case NOTIFICATION_JOB.SUPPORT_TRIAGE:
        if (job.data.kind !== 'support-triage') throw new Error('Invalid triage payload');
        await this.supportMessages.processTriage(job.data.messageId, job.data.message);
        return;
      case NOTIFICATION_JOB.SWEEP_ORPHANS:
        if (job.data.kind !== 'sweep-orphans') throw new Error('Invalid sweep payload');
        await this.sweepOrphans();
        return;
      default:
        throw new Error(`Unknown notification job: ${job.name}`);
    }
  }

  @OnWorkerEvent('completed')
  onCompleted(job: Job<NotificationJobData>): void {
    const requestId =
      job.data && 'requestId' in job.data ? job.data.requestId : undefined;
    this.logger.log(
      `Job completed: requestId=${requestId ?? 'none'} id=${job.id} name=${job.name} attempts=${job.attemptsMade}`,
    );
  }

  @OnWorkerEvent('failed')
  onFailed(job: Job<NotificationJobData> | undefined, error: Error): void {
    this.logger.error(
      `Job failed: id=${job?.id ?? 'unknown'} name=${job?.name ?? 'unknown'} attempts=${job?.attemptsMade ?? 0} error=${error.name}`,
    );
  }

  private async once(key: string, action: () => Promise<void>): Promise<void> {
    const sentKey = `notification:sent:${key}`;
    const lockKey = `notification:lock:${key}`;
    if (await this.redis.get(sentKey)) return;

    const token = randomUUID();
    const claimed = await this.redis.set(lockKey, token, 'PX', 30_000, 'NX');
    if (claimed !== 'OK') {
      if (await this.redis.get(sentKey)) return;
      throw new Error('Notification is already being processed');
    }

    try {
      await action();
      await this.redis.set(sentKey, '1', 'EX', 90 * 24 * 60 * 60);
    } finally {
      await this.redis.eval(
        "if redis.call('get', KEYS[1]) == ARGV[1] then return redis.call('del', KEYS[1]) else return 0 end",
        1,
        lockKey,
        token,
      );
    }
  }

  private async sweepOrphans(): Promise<void> {
    const completed = await this.queue.clean(7 * 24 * 60 * 60 * 1_000, 1_000, 'completed');
    const failed = await this.queue.clean(30 * 24 * 60 * 60 * 1_000, 1_000, 'failed');
    this.logger.log(`Orphan sweep removed ${completed.length} completed and ${failed.length} failed jobs`);
  }
}
