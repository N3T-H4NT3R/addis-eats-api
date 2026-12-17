import type { Order, OrderStatus } from './order.types';

export interface OrderRepository {
  all(): Order[];
  byId(id: number): Order | undefined;
  updateStatus(id: number, status: OrderStatus): Order | undefined;
  delete(id: number): boolean;
  create(order: Omit<Order, 'id'>): Order;
}

export class InMemoryOrderRepository implements OrderRepository {
  private readonly orders: Map<number, Order>;
  private nextId: number;

  constructor(initialOrders: Order[] = []) {
    this.orders = new Map(
      initialOrders.map((order) => [order.id, { ...order }]),
    );
    this.nextId = Math.max(0, ...this.orders.keys()) + 1;
  }

  all(): Order[] {
    return [...this.orders.values()];
  }

  byId(id: number): Order | undefined {
    return this.orders.get(id);
  }

  updateStatus(id: number, status: OrderStatus): Order | undefined {
    const order = this.orders.get(id);
    if (!order) {
      return undefined;
    }
    order.status = status;
    return order;
  }

  delete(id: number): boolean {
    return this.orders.delete(id);
  }

  create(order: Omit<Order, 'id'>): Order {
    const created: Order = { id: this.nextId, ...order };
    this.nextId += 1;
    this.orders.set(created.id, created);
    return created;
  }
}
