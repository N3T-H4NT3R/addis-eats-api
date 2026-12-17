import { InjectQueue } from '@nestjs/bullmq';
import { Injectable, Logger } from '@nestjs/common';
import type { Job, Queue } from 'bullmq';
import type { Order } from '../../orders/order.types';
import { NOTIFICATIONS_QUEUE, NOTIFICATION_JOB } from './notifications-queue.constants';
import type { NotificationJobData } from './notifications-queue.types';

@Injectable()
export class NotificationsQueueProducer {
  private readonly logger = new Logger(NotificationsQueueProducer.name);

  constructor(
    @InjectQueue(NOTIFICATIONS_QUEUE)
    private readonly queue: Queue<NotificationJobData>,
  ) {}

  enqueueOrderConfirmation(order: Order, requestId?: string): Promise<Job<NotificationJobData>> {
    this.logger.log(
      `Order notification queued: requestId=${requestId ?? 'none'} orderId=${order.id}`,
    );
    return this.queue.add(
      NOTIFICATION_JOB.ORDER_CONFIRMATION,
      { kind: 'order-confirmation', order, requestId },
      this.notificationOptions(`order-confirmed-${order.id}`),
    );
  }

  enqueueOrderStatusChanged(
    orderId: number,
    previousStatus: Order['status'],
    status: Order['status'],
    occurredAt: string,
    requestId?: string,
  ): Promise<Job<NotificationJobData>> {
    return this.queue.add(
      NOTIFICATION_JOB.ORDER_STATUS_CHANGED,
      {
        kind: 'order-status-changed',
        orderId,
        previousStatus,
        status,
        occurredAt,
        requestId,
      },
      this.notificationOptions(`order-status-${orderId}-${occurredAt}`),
    );
  }

  enqueueSupportTriage(messageId: string, message: string): Promise<Job<NotificationJobData>> {
    return this.queue.add(
      NOTIFICATION_JOB.SUPPORT_TRIAGE,
      { kind: 'support-triage', messageId, message },
      this.notificationOptions(`support-triage-${messageId}`),
    );
  }

  enqueueOrphanSweep(scheduledFor: string): Promise<Job<NotificationJobData>> {
    return this.queue.add(
      NOTIFICATION_JOB.SWEEP_ORPHANS,
      { kind: 'sweep-orphans', scheduledFor },
      {
        jobId: `sweep-orphans-${scheduledFor}`,
        removeOnComplete: { age: 30 * 24 * 60 * 60 },
        removeOnFail: { age: 90 * 24 * 60 * 60 },
      },
    );
  }

  private notificationOptions(jobId: string) {
    return {
      jobId,
      attempts: 5,
      backoff: { type: 'exponential' as const, delay: 2_000 },
      removeOnComplete: { age: 30 * 24 * 60 * 60 },
      removeOnFail: { age: 90 * 24 * 60 * 60 },
    };
  }
}
