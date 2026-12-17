export interface OrderStatusChangedEventPayload {
  orderId: number;
  previousStatus: string;
  status: string;
  occurredAt: string;
}

export interface DishUpdatedEventPayload {
  dishId: number;
  restaurantId: number;
  occurredAt: string;
}
