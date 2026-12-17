import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { Request } from 'express';
import type { JwtPayload } from '../auth/jwt.strategy';
import { DISH_REPOSITORY } from './dishes.constants';
import type { DishRepository } from './dishes.repository';
import { DISH_POLICY_KEY } from './dish-policy.decorator';
import { DishPolicy } from './dish-policy';
import type { Dish } from './dish.types';

type DishRequest = Request & { user?: JwtPayload; dish?: Dish };

@Injectable()
export class DishPolicyGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    @Inject(DISH_REPOSITORY) private readonly dishes: DishRepository,
    private readonly policy: DishPolicy,
  ) {}

  canActivate(context: ExecutionContext): boolean {
    if (context.getType() !== 'http') return true;
    const guarded = this.reflector.getAllAndOverride<boolean>(DISH_POLICY_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (!guarded) return true;

    const request = context.switchToHttp().getRequest<DishRequest>();
    const dish = this.dishes.byId(Number(request.params.id));
    if (!dish) throw new NotFoundException('Dish not found');

    request.dish = dish;
    if (!request.user || !this.policy.canEdit(request.user, dish)) {
      throw new ForbiddenException('You are not allowed to edit this dish');
    }
    return true;
  }
}
