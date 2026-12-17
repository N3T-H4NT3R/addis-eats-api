import { CanActivate, ExecutionContext, ForbiddenException, Inject, Injectable } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { Request } from 'express';
import type { JwtPayload } from '../auth/jwt.strategy';
import { IMAGE_UPLOAD_POLICY, type ImageUploadTarget } from './image-upload-policy.decorator';
import { RESTAURANT_REPOSITORY } from '../restaurants/restaurants.constants';
import type { RestaurantRepository } from '../restaurants/restaurants.repository';
import { DISH_REPOSITORY } from '../dishes/dishes.constants';
import type { DishRepository } from '../dishes/dishes.repository';

@Injectable()
export class ImageUploadPolicyGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    @Inject(RESTAURANT_REPOSITORY) private readonly restaurants: RestaurantRepository,
    @Inject(DISH_REPOSITORY) private readonly dishes: DishRepository,
  ) {}

  canActivate(context: ExecutionContext): boolean {
    if (context.getType() !== 'http') return true;
    const target = this.reflector.getAllAndOverride<ImageUploadTarget>(IMAGE_UPLOAD_POLICY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (!target) return true;

    const request = context.switchToHttp().getRequest<Request & { user?: JwtPayload }>();
    const roles = request.user?.roles ?? [];
    if (roles.includes('admin')) return true;
    if (roles.includes('staff')) {
      const id = Number(request.params.id);
      const restaurantId = target === 'restaurant'
        ? (this.restaurants.byId(id) ? id : undefined)
        : this.dishes.byId(id)?.restaurantId;
      if (restaurantId === undefined || restaurantId === request.user?.restaurantId) return true;
    }
    throw new ForbiddenException('Only restaurant staff and admins may update images');
  }
}
