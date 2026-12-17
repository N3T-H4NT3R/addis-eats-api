import { SetMetadata } from '@nestjs/common';

export const DISH_POLICY_KEY = 'dish-policy';

export const CheckDishPolicy = () => SetMetadata(DISH_POLICY_KEY, true);
