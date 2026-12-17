export interface Dish {
  id: number;
  restaurantId: number;
  name: string;
  priceSantim: number;
  imageKey?: string;
  thumbnailKey?: string;
}
