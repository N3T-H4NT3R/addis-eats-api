import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { Request } from 'express';
import type { JwtPayload } from '../auth/jwt.strategy';
import { ORDER_POLICY_KEY } from './order-policy.decorator';
import type { OrderAction } from './order-policy';
import { OrderPolicy } from './order-policy';
import type { Order } from './order.types';
import { OrdersService } from './orders.service';

type OrderRequest = Request & { user?: JwtPayload; order?: Order };

@Injectable()
export class OrderPolicyGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly orders: OrdersService,
    private readonly policy: OrderPolicy,
  ) {}

  canActivate(context: ExecutionContext): boolean {
    if (context.getType() !== 'http') return true;
    const action = this.reflector.getAllAndOverride<OrderAction>(ORDER_POLICY_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (!action) return true;

    const request = context.switchToHttp().getRequest<OrderRequest>();
    const id = Number(request.params.id);
    const order = this.orders.findOne(id);
    request.order = order;

    const user = request.user;
    if (!user || !this.policy.can('read', user, order)) {
      throw new NotFoundException('Order not found');
    }
    if (!this.policy.can(action, user, order)) {
      throw new ForbiddenException('You are not allowed to perform this order action');
    }
    return true;
  }
}