import type { Restaurant } from './restaurant.types';

export const restaurantSeed: Restaurant[] = [
  { id: 1, name: 'Yod Abyssinia', isOpen: true },
  { id: 2, name: 'Cafe Addis', isOpen: true },
  { id: 3, name: 'Addis Grill', isOpen: true },
  // Closed kitchens still exist and their past orders are readable, but a
  // create() against this restaurant is a 409 state refusal, not a 404.
  { id: 4, name: 'Habesha House', isOpen: false },
];