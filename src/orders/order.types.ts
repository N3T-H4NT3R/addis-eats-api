export const ORDER_STATUSES = [
  'PENDING',
  'PREPARING',
  'READY',
  'DELIVERED',
  'CANCELLED',
] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];

export const AREAS = ['Bole', 'Kazanchis', 'Piassa', 'Mercato'] as const;
export type Area = (typeof AREAS)[number];

// Fields a client may sort by. `-` prefix (parsed in common/query) gives desc.
export const ORDER_SORT_FIELDS = ['id', 'customer', 'area', 'totalSantim'] as const;

// Every field on an Order — used to validate `?fields=` sparse responses.
export const ORDER_FIELDS = [
  'id',
  'customer',
  'area',
  'status',
  'restaurantId',
  'totalSantim',
] as const;
export type OrderField = (typeof ORDER_FIELDS)[number];

export interface OrderLine {
  dishId: number;
  quantity: number;
  unitPriceSantim: number;
}

export interface Order {
  readonly id: number;
  customer: string;
  area: Area;
  status: OrderStatus;
  restaurantId: number;
  totalSantim: number;
  lines: OrderLine[];
  customerId?: number;
  courierId?: number;
}
