export const RESTAURANT_SORT_FIELDS = ['id', 'name'] as const;

export const RESTAURANT_FIELDS = ['id', 'name'] as const;
export type RestaurantField = (typeof RESTAURANT_FIELDS)[number];

export interface Restaurant {
  id: number;
  name: string;
  imageKey?: string;
  thumbnailKey?: string;
  // Whether the kitchen is accepting new orders right now. A closed restaurant
  // still exists (its past orders are readable) but refuses a create() — a
  // state refusal that answers 409, not 404.
  isOpen: boolean;
}
