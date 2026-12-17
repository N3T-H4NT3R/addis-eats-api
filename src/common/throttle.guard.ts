import {
  CanActivate,
  ExecutionContext,
  HttpException,
  HttpStatus,
  Injectable,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { Request, Response } from 'express';
import {
  SKIP_THROTTLE,
  THROTTLE_POLICY,
  type ThrottlePolicy,
} from './throttle.decorator';

type Counter = { hits: number; resetsAt: number };
type RequestWithId = Request & { requestId?: string };

@Injectable()
export class ThrottleGuard implements CanActivate {
  private readonly counters = new Map<string, Counter>();
  private readonly globalPolicy: ThrottlePolicy = { limit: 400, ttl: 60_000 };

  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    if (context.getType() !== 'http') return true;
    const handler = context.getHandler();
    const controller = context.getClass();
    if (this.reflector.getAllAndOverride<boolean>(SKIP_THROTTLE, [handler, controller])) {
      return true;
    }

    const request = context.switchToHttp().getRequest<RequestWithId>();
    const response = context.switchToHttp().getResponse<Response>();
    const tracker = request.ip || request.socket.remoteAddress || 'unknown';
    const policy = this.reflector.getAllAndOverride<ThrottlePolicy>(THROTTLE_POLICY, [
      handler,
      controller,
    ]);

    if (policy?.global !== false) {
      this.consume(`global:${tracker}`, this.globalPolicy, response);
    }
    if (policy) {
      this.consume(
        `route:${tracker}:${controller.name}:${handler.name}`,
        policy,
        response,
      );
    }
    this.pruneExpiredCounters();
    return true;
  }

  private consume(key: string, policy: ThrottlePolicy, response: Response): void {
    const now = Date.now();
    let counter = this.counters.get(key);
    if (!counter || counter.resetsAt <= now) {
      counter = { hits: 0, resetsAt: now + policy.ttl };
      this.counters.set(key, counter);
    }
    counter.hits += 1;
    if (counter.hits <= policy.limit) return;

    response.setHeader('Retry-After', String(Math.max(1, Math.ceil((counter.resetsAt - now) / 1000))));
    throw new HttpException('Too Many Requests', HttpStatus.TOO_MANY_REQUESTS);
  }

  private pruneExpiredCounters(): void {
    if (this.counters.size <= 10_000) return;
    const now = Date.now();
    for (const [key, counter] of this.counters) {
      if (counter.resetsAt <= now) this.counters.delete(key);
    }
  }
}
