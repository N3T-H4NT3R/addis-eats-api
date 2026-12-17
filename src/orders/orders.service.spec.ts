import { OrderNotFoundError, InvalidTransitionError } from './orders.errors';
import { ordersSeed } from './orders.seed';
import { InMemoryOrderRepository } from './orders.repository';
import { OrdersService } from './orders.service';
import { dishesSeed } from '../dishes/dishes.seed';
import { InMemoryDishRepository } from '../dishes/dishes.repository';
import { restaurantSeed } from '../restaurants/restaurant-seed';
import { InMemoryRestaurantRepository } from '../restaurants/restaurants.repository';
import {
  RestaurantNotFoundError,
  RestaurantClosedError,
} from '../restaurants/restaurants.errors';
import { DishNotFoundError, DishNotOnMenuError } from '../dishes/dish.errors';
import type { CreateOrderDto } from './dto/create-order.dto';
import type { FindOrdersQueryDto } from './dto/find-orders-query.dto';

describe('OrdersService', () => {
  let service: OrdersService;

  beforeEach(() => {
    service = new OrdersService(
      new InMemoryOrderRepository(ordersSeed),
      new InMemoryRestaurantRepository(restaurantSeed),
      new InMemoryDishRepository(dishesSeed),
    );
  });

  const query = (
    overrides: Partial<FindOrdersQueryDto> = {},
  ): FindOrdersQueryDto =>
    ({ limit: 20, offset: 0, sort: 'id', ...overrides }) as FindOrdersQueryDto;

  // A complete, valid create body (restaurant 1, Doro Wat ×2 = 24,000 santim).
  const validOrder = (
    overrides: Partial<CreateOrderDto> = {},
  ): CreateOrderDto =>
    ({
      customer: 'Selam',
      phone: '0912345678',
      area: 'Bole',
      restaurantId: 1,
      isScheduled: false,
      lines: [{ dishId: 1, quantity: 2 }],
      ...overrides,
    }) as CreateOrderDto;

  it('returns all 14 orders on the default page', () => {
    const page = service.findAll(query());
    expect(page.total).toBe(14);
    expect(page.items).toHaveLength(14);
  });

  it('pages the orders — page two differs from page one', () => {
    expect(service.findAll(query({ limit: 5 })).items).toHaveLength(5);
    const page2 = service.findAll(query({ limit: 5, offset: 5 }));
    expect(page2.items).toHaveLength(5);
    expect(page2.items[0].id).toBe(6);
  });

  it('filters by status', () => {
    const page = service.findAll(query({ status: ['PENDING'] }));
    expect(page.total).toBe(4);
    expect(page.items.every((order) => order.status === 'PENDING')).toBe(true);
  });

  it('filters by several statuses at once (comma convention)', () => {
    const page = service.findAll(query({ status: ['PENDING', 'PREPARING'] }));
    expect(page.total).toBe(7);
    expect(
      page.items.every(
        (order) => order.status === 'PENDING' || order.status === 'PREPARING',
      ),
    ).toBe(true);
  });

  it('filters by area', () => {
    const page = service.findAll(query({ area: ['Bole'] }));
    expect(page.total).toBe(4);
    expect(page.items.every((order) => order.area === 'Bole')).toBe(true);
  });

  it('returns the orders of one restaurant', () => {
    const page = service.findByRestaurant(1, query());
    expect(page.total).toBe(4);
    expect(page.items.every((order) => order.restaurantId === 1)).toBe(true);
  });

  it('sorts descending with a leading minus', () => {
    const page = service.findAll(query({ sort: '-totalSantim' }));
    const totals = page.items.map((order) => order.totalSantim);
    expect(totals).toEqual([...totals].sort((a, b) => b - a));
    expect(totals[0]).toBe(19500);
  });

  it('sorts by several keys, first wins ties', () => {
    const page = service.findAll(query({ sort: 'area,-totalSantim' }));
    const areas = page.items.map((order) => order.area);
    // Primary key (area) ascending across the page.
    expect([...areas].sort()).toEqual(areas);
  });

  it('projects only the requested fields', () => {
    const page = service.findAll(query({ fields: ['id', 'area'] }));
    expect(page.items.length).toBeGreaterThan(0);
    for (const item of page.items) {
      expect(Object.keys(item).sort()).toEqual(['area', 'id']);
    }
  });

  it('finds an order by id', () => {
    expect(service.findOne(1)).toEqual(ordersSeed[0]);
  });

  it('throws when an order does not exist', () => {
    expect(() => service.findOne(999)).toThrow(OrderNotFoundError);
  });

  it('updates the status of an order', () => {
    const updated = service.updateStatus(1, 'PREPARING');
    expect(updated.status).toBe('PREPARING');
    expect(service.findOne(1).status).toBe('PREPARING');
  });

  it('throws when updating a missing order', () => {
    expect(() => service.updateStatus(999, 'PREPARING')).toThrow(
      OrderNotFoundError,
    );
  });

  it('removes an order', () => {
    service.remove(1);
    expect(() => service.findOne(1)).toThrow(OrderNotFoundError);
  });

  it('is idempotent — removing a missing order does not throw', () => {
    expect(() => service.remove(999)).not.toThrow();
  });

  // --- create() guards: existence, state, relationship, work ---

  it('creates an order and computes the total on the server', () => {
    const order = service.create(validOrder());
    expect(order.id).toBe(15);
    expect(order.status).toBe('PENDING');
    // Doro Wat (dish 1, 12,000) × 2 = 24,000 santim — never sent, computed.
    expect(order.totalSantim).toBe(24000);
    expect(order.lines).toEqual([
      { dishId: 1, quantity: 2, unitPriceSantim: 12000 },
    ]);
  });

  it('rejects an order for a missing restaurant (existence -> 404)', () => {
    expect(() => service.create(validOrder({ restaurantId: 999 }))).toThrow(
      RestaurantNotFoundError,
    );
  });

  it('rejects an order for a closed restaurant (state -> 409)', () => {
    // Restaurant 4 is closed; dish 7 belongs to it, so only the state rule fires.
    expect(() =>
      service.create(
        validOrder({ restaurantId: 4, lines: [{ dishId: 7, quantity: 1 }] }),
      ),
    ).toThrow(RestaurantClosedError);
  });

  it('rejects a line whose dish does not exist (dish existence -> 404)', () => {
    expect(() =>
      service.create(validOrder({ lines: [{ dishId: 999, quantity: 1 }] })),
    ).toThrow(DishNotFoundError);
  });

  it('rejects a dish from another restaurant (relationship -> 422)', () => {
    // Dish 3 (Shiro) belongs to restaurant 2, not restaurant 1.
    expect(() =>
      service.create(validOrder({ lines: [{ dishId: 3, quantity: 1 }] })),
    ).toThrow(DishNotOnMenuError);
  });

  it('checks existence before state (404 outranks 409)', () => {
    // A missing restaurant that would also be closed reports the 404 first.
    expect(() => service.create(validOrder({ restaurantId: 99 }))).toThrow(
      RestaurantNotFoundError,
    );
  });

  it('sums several lines into one total', () => {
    const order = service.create(
      validOrder({
        lines: [
          { dishId: 1, quantity: 2 }, // 12,000 × 2
          { dishId: 2, quantity: 1 }, // 18,000 × 1
        ],
      }),
    );
    expect(order.totalSantim).toBe(12000 * 2 + 18000);
  });

  // --- status transitions ---

  it('allows PENDING -> PREPARING', () => {
    expect(service.updateStatus(1, 'PREPARING').status).toBe('PREPARING');
  });

  it('refuses DELIVERED -> PENDING with a 409 transition error', () => {
    // Order 4 is DELIVERED, a terminal status.
    expect(() => service.updateStatus(4, 'PENDING')).toThrow(
      InvalidTransitionError,
    );
  });

  it('refuses CANCELLED -> anything with a 409 transition error', () => {
    // Order 5 is CANCELLED, a terminal status.
    expect(() => service.updateStatus(5, 'PENDING')).toThrow(
      InvalidTransitionError,
    );
  });
});
