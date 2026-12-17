import { DishNotFoundError } from './dish.errors';
import { RestaurantNotFoundError } from '../restaurants/restaurants.errors';
import { dishesSeed } from './dishes.seed';
import { InMemoryDishRepository } from './dishes.repository';
import { restaurantSeed } from '../restaurants/restaurant-seed';
import { InMemoryRestaurantRepository } from '../restaurants/restaurants.repository';
import { DishesService } from './dishes.service';

describe('DishesService', () => {
  let service: DishesService;

  beforeEach(() => {
    service = new DishesService(
      new InMemoryDishRepository(dishesSeed),
      new InMemoryRestaurantRepository(restaurantSeed),
    );
  });

  it('returns all seeded dishes', () => {
    expect(service.findAll().items).toHaveLength(8);
  });

  it('filters dishes by restaurant', () => {
    const dishes = service.findAll(1).items;

    expect(dishes).toHaveLength(2);
    expect(dishes.every((dish) => dish.restaurantId === 1)).toBe(true);
  });

  it('paginates dish collections', () => {
    const page = service.findAll(undefined, 2, 2);

    expect(page.items).toEqual(dishesSeed.slice(2, 4));
    expect(page.total).toBe(8);
    expect(page.limit).toBe(2);
    expect(page.offset).toBe(2);
  });

  it('finds a dish by id', () => {
    expect(service.find(1)).toEqual(dishesSeed[0]);
  });

  it('throws when a dish does not exist', () => {
    expect(() => service.find(999)).toThrow(DishNotFoundError);
  });

  it('creates a dish for an existing restaurant', () => {
    expect(
      service.create({
        name: 'Injera',
        priceSantim: 2500,
        restaurantId: 1,
      }),
    ).toEqual({
      id: 9,
      name: 'Injera',
      priceSantim: 2500,
      restaurantId: 1,
    });
  });

  it('rejects a dish for a missing restaurant', () => {
    expect(() =>
      service.create({
        name: 'Injera',
        priceSantim: 2500,
        restaurantId: 999,
      }),
    ).toThrow(RestaurantNotFoundError);
  });
});
