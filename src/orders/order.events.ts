import type { Order, OrderStatus } from './order.types';

export const ORDER_STATUS_CHANGED_EVENT = 'orders.status-changed';

export interface OrderStatusChangedEvent {
  readonly order: Order;
  readonly previousStatus: OrderStatus;
  readonly occurredAt: string;
}