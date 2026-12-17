import { OrderNotFoundError, InvalidTransitionError } from './orders.errors';
import { paginate, type Page } from '../common/page';
import { compareBySortKeys, parseSort, projectFields } from '../common/query';
import type { CreateOrderDto } from './dto/create-order.dto';
import type { OrderLineDto } from './dto/order-line.dto';
import type { FindOrdersQueryDto } from './dto/find-orders-query.dto';
import type { OrderRepository } from './orders.repository';
import type { RestaurantRepository } from '../restaurants/restaurants.repository';
import type { DishRepository } from '../dishes/dishes.repository';
import type { Dish } from '../dishes/dish.types';
import {
  RestaurantNotFoundError,
  RestaurantClosedError,
} from '../restaurants/restaurants.errors';
import { DishNotFoundError, DishNotOnMenuError } from '../dishes/dish.errors';
import type { Area, Order, OrderLine, OrderStatus } from './order.types';
import { ORDER_SORT_FIELDS } from './order.types';
import type { PinoLogger } from 'nestjs-pino';
import type { JwtPayload } from '../auth/jwt.strategy';
import type { NotificationsService } from '../notifications/notifications.service';
import type { EventEmitter2 } from '@nestjs/event-emitter';
import { ORDER_STATUS_CHANGED_EVENT } from './order.events';
import { TRANSITIONS } from './transitions';
import { getRequestId } from '../common/request-context';

type OrderFilters = {
  status?: OrderStatus[];
  area?: Area[];
  restaurantId?: number;
};

export class OrdersService {
  constructor(
    private readonly repository: OrderRepository,
    private readonly restaurants: RestaurantRepository,
    private readonly dishes: DishRepository,
    private readonly logger?: PinoLogger,
    private readonly notifications?: NotificationsService,
    private readonly events?: EventEmitter2,
  ) {
    this.logger?.setContext('OrdersService');
  }

  findAll(query: FindOrdersQueryDto, user?: JwtPayload): Page<Partial<Order>> {
    return this.toPage(
      this.applyFilters(this.visibleToUser(this.repository.all(), user), {
        status: query.status,
        area: query.area,
      }),
      query,
    );
  }

  findByRestaurant(
    restaurantId: number,
    query: FindOrdersQueryDto,
  ): Page<Partial<Order>> {
    return this.toPage(
      this.applyFilters(this.repository.all(), {
        status: query.status,
        area: query.area,
        restaurantId,
      }),
      query,
    );
  }

  findOne(id: number): Order {
    const order = this.repository.byId(id);
    if (!order) {
      throw new OrderNotFoundError(id);
    }
    return order;
  }

  updateStatus(id: number, status: OrderStatus): Order {
    const order = this.findOne(id); // 404 outranks the transition check
    return this.updateStatusForOrder(order, status);
  }

  updateStatusForOrder(order: Order, status: OrderStatus): Order {
    if (order.status === status) return order;
    if (!TRANSITIONS[order.status].includes(status)) {
      throw new InvalidTransitionError(order.status, status);
    }
    const previousStatus = order.status;
    const updated = this.repository.updateStatus(order.id, status);
    if (!updated) {
      throw new OrderNotFoundError(order.id);
    }
    this.events?.emit(ORDER_STATUS_CHANGED_EVENT, {
      order: { ...updated },
      previousStatus,
      occurredAt: new Date().toISOString(),
    });
    return updated;
  }

  cancelForOrder(order: Order): Order {
    return this.updateStatusForOrder(order, 'CANCELLED');
  }

  // DELETE is idempotent: removing an order that is already gone satisfies the
  // caller's intent, so it answers 204 rather than 404. A retry after a dropped
  // connection must not look like a failure.
  remove(id: number): void {
    this.repository.delete(id);
  }

  // Create. The guards run in a fixed order — existence, state, relationship,
  // then work — so a caller who sends two bad ids is always told about the
  // cheapest, most informative one first. Each guard throws and returns, so
  // the happy path reads top to bottom in one column.
  create(dto: CreateOrderDto, customerId?: number): Order {
    // 1 — existence: the restaurant must be real.
    const restaurant = this.restaurants.byId(dto.restaurantId);
    if (!restaurant) {
      throw new RestaurantNotFoundError(dto.restaurantId);
    }

    // 2 — state: a real restaurant that is closed is a 409, not a 404.
    if (!restaurant.isOpen) {
      throw new RestaurantClosedError(restaurant.id);
    }

    // 3 — relationships: every dish on the lines exists and is on this
    // restaurant's menu. A missing dish is existence (404); a dish from
    // another restaurant is a relationship refusal (422).
    const dishes: Dish[] = [];
    for (const line of dto.lines) {
      const dish = this.dishes.byId(line.dishId);
      if (!dish) {
        throw new DishNotFoundError(line.dishId);
      }
      if (dish.restaurantId !== restaurant.id) {
        throw new DishNotOnMenuError(dish.id, restaurant.id);
      }
      dishes.push(dish);
    }

    // 4 — work: the total is computed on the server, from the dishes, never
    // sent. A client that cannot name a total cannot order Doro Wat for one
    // santim.
    const lines = this.captureLines(dishes, dto.lines);
    const totalSantim = lines.reduce(
      (sum, line) => sum + line.unitPriceSantim * line.quantity,
      0,
    );
    const order = this.repository.create({
      customer: dto.customer,
      area: dto.area,
      restaurantId: dto.restaurantId,
      status: 'PENDING',
      totalSantim,
      lines,
      customerId,
    });
    this.logger?.info(
      { orderId: order.id, requestId: getRequestId() },
      'order created',
    );
    if (this.notifications) {
      void this.notifications.orderPlaced(order, getRequestId()).catch(() => {
        // Never put owner addresses or provider error details in application logs.
        this.logger?.error(
          { orderId: order.id },
          'Order confirmation notification failed',
        );
      });
    }
    return order;
  }

  private visibleToUser(orders: Order[], user?: JwtPayload): Order[] {
    if (!user) return orders;
    if (user.roles.includes('customer')) {
      return orders.filter((order) => order.customerId === user.sub);
    }
    if (user.roles.includes('staff')) {
      return orders.filter((order) => order.restaurantId === user.restaurantId);
    }
    if (user.roles.includes('admin')) return orders;
    if (user.roles.includes('courier')) {
      return orders.filter((order) => order.courierId === user.sub);
    }
    return [];
  }

  /** Capture each dish's price at order time, before later menu changes. */
  private captureLines(
    dishes: Dish[],
    lines: OrderLineDto[],
  ): OrderLine[] {
    const priceById = new Map(
      dishes.map((dish) => [dish.id, dish.priceSantim]),
    );
    return lines.map((line) => {
      const price = priceById.get(line.dishId);
      if (price === undefined) {
        throw new Error(`Validated dish ${line.dishId} has no price.`);
      }
      return {
        dishId: line.dishId,
        quantity: line.quantity,
        unitPriceSantim: price,
      };
    });
  }

  // Filter, then sort, then page — never page before filtering.
  private applyFilters(rows: Order[], filters: OrderFilters): Order[] {
    let result = rows;
    const { restaurantId, status, area } = filters;
    if (restaurantId !== undefined) {
      result = result.filter((order) => order.restaurantId === restaurantId);
    }
    if (status && status.length > 0) {
      result = result.filter((order) => status.includes(order.status));
    }
    if (area && area.length > 0) {
      result = result.filter((order) => area.includes(order.area));
    }
    return result;
  }

  private toPage(
    rows: Order[],
    query: FindOrdersQueryDto,
  ): Page<Partial<Order>> {
    const sortKeys = parseSort(query.sort, ORDER_SORT_FIELDS, 'id');
    const sorted = [...rows].sort((a, b) => compareBySortKeys(a, b, sortKeys));
    const page = paginate(sorted, query.limit, query.offset);
    const fields = query.fields;
    const items: Partial<Order>[] =
      fields && fields.length > 0
        ? page.items.map((order) => projectFields(order, fields))
        : page.items;
    return { items, total: page.total, limit: page.limit, offset: page.offset };
  }
}
