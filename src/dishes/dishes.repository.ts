import type { Dish } from './dish.types';

export interface DishRepository {
  all(): Dish[];
  byId(id: number): Dish | undefined;
  byRestaurantId(restaurantId: number): Dish[];
  create(dish: Omit<Dish, 'id'>): Dish;
  update(id: number, dish: Partial<Omit<Dish, 'id'>>): Dish | undefined;
  setImageKeys(id: number, keys: Pick<Dish, 'imageKey' | 'thumbnailKey'>): void;
}

export class InMemoryDishRepository implements DishRepository {
  private readonly dishes: Map<number, Dish>;
  private nextId: number;

  constructor(initialDishes: Dish[] = []) {
    this.dishes = new Map(initialDishes.map((dish) => [dish.id, dish]));
    this.nextId = Math.max(0, ...this.dishes.keys()) + 1;
  }

  all(): Dish[] {
    return [...this.dishes.values()];
  }

  byId(id: number): Dish | undefined {
    return this.dishes.get(id);
  }

  byRestaurantId(restaurantId: number): Dish[] {
    return this.all().filter((dish) => dish.restaurantId === restaurantId);
  }

  create(dish: Omit<Dish, 'id'>): Dish {
    const createdDish: Dish = { id: this.nextId, ...dish };
    this.nextId += 1;
    this.dishes.set(createdDish.id, createdDish);
    return createdDish;
  }

  update(
    id: number,
    changes: Partial<Omit<Dish, 'id'>>,
  ): Dish | undefined {
    const dish = this.dishes.get(id);
    if (!dish) return undefined;
    const updated = { ...dish, ...changes };
    this.dishes.set(id, updated);
    return updated;
  }

  setImageKeys(id: number, keys: Pick<Dish, 'imageKey' | 'thumbnailKey'>): void {
    const dish = this.dishes.get(id);
    if (!dish) throw new Error(`Dish ${id} disappeared during image update`);
    this.dishes.set(id, { ...dish, ...keys });
  }
}
