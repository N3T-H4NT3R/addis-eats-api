import type { Dish } from './dish.types';

export const DISH_UPDATED_EVENT = 'dishes.updated';

export interface DishUpdatedEvent {
  readonly dish: Dish;
  readonly occurredAt: string;
}
