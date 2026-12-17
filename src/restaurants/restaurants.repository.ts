import type { Restaurant } from './restaurant.types';

export interface RestaurantRepository {
  all(): Restaurant[];
  byId(id: number): Restaurant | undefined;
  setImageKeys(id: number, keys: Pick<Restaurant, 'imageKey' | 'thumbnailKey'>): void;
}

export class InMemoryRestaurantRepository implements RestaurantRepository {
  private readonly restaurants: Map<number, Restaurant>;

  constructor(initialRestaurants: Restaurant[] = []) {
    this.restaurants = new Map(
      initialRestaurants.map((restaurant) => [restaurant.id, restaurant]),
    );
  }

  all(): Restaurant[] {
    return [...this.restaurants.values()];
  }

  byId(id: number): Restaurant | undefined {
    return this.restaurants.get(id);
  }

  setImageKeys(
    id: number,
    keys: Pick<Restaurant, 'imageKey' | 'thumbnailKey'>,
  ): void {
    const restaurant = this.restaurants.get(id);
    if (!restaurant) throw new Error(`Restaurant ${id} disappeared during image update`);
    this.restaurants.set(id, { ...restaurant, ...keys });
  }
}
