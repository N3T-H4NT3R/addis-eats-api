import { SetMetadata } from '@nestjs/common';
import type { OrderAction } from './order-policy';

export const ORDER_POLICY_KEY = 'order-policy-action';
export const CheckPolicy = (action: OrderAction) =>
  SetMetadata(ORDER_POLICY_KEY, action);