import type { Dish } from './dish.types';

export const dishesSeed: Dish[] = [
  { id: 1, restaurantId: 1, name: 'Doro Wat', priceSantim: 12000 },
  { id: 2, restaurantId: 1, name: 'Kitfo', priceSantim: 18000 },
  { id: 3, restaurantId: 2, name: 'Shiro', priceSantim: 7500 },
  { id: 4, restaurantId: 2, name: 'Firfir', priceSantim: 8500 },
  { id: 5, restaurantId: 3, name: 'Tibs', priceSantim: 14000 },
  { id: 6, restaurantId: 3, name: 'Dulet', priceSantim: 16000 },
  { id: 7, restaurantId: 4, name: 'Beyaynet', priceSantim: 13000 },
  { id: 8, restaurantId: 4, name: 'Gored Gored', priceSantim: 19500 },
];
