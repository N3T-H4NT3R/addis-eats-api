import { Injectable, Logger } from '@nestjs/common';
import { OnEvent } from '@nestjs/event-emitter';
import {
  ORDER_STATUS_CHANGED_EVENT,
  type OrderStatusChangedEvent,
} from '../../orders/order.events';
import { NotificationsQueueProducer } from './notifications-queue.producer';

@Injectable()
export class OrderStatusQueueListener {
  private readonly logger = new Logger(OrderStatusQueueListener.name);

  constructor(private readonly queue: NotificationsQueueProducer) {}

  @OnEvent(ORDER_STATUS_CHANGED_EVENT)
  handle(event: OrderStatusChangedEvent): void {
    void this.queue
      .enqueueOrderStatusChanged(
        event.order.id,
        event.previousStatus,
        event.order.status,
        event.occurredAt,
      )
      .catch((error: unknown) => {
        this.logger.error(
          `Could not enqueue order status event: ${
            error instanceof Error ? error.message : 'unknown error'
          }`,
        );
      });
  }
}
