import type { Order } from '../../orders/order.types';

export type NotificationJobData =
  | { kind: 'order-confirmation'; order: Order; requestId?: string }
  | {
      kind: 'order-status-changed';
      orderId: number;
      previousStatus: Order['status'];
      status: Order['status'];
      occurredAt: string;
      requestId?: string;
    }
  | { kind: 'support-triage'; messageId: string; message: string; requestId?: string }
  | { kind: 'sweep-orphans'; scheduledFor: string; requestId?: string };
