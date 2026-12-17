import { SetMetadata } from '@nestjs/common';

export const THROTTLE_POLICY = 'security:throttle-policy';
export const SKIP_THROTTLE = 'security:skip-throttle';

export interface ThrottlePolicy {
  limit: number;
  ttl: number;
  /** Whether this route also consumes the global per-IP budget. */
  global?: boolean;
}

export const Throttle = (policy: ThrottlePolicy): MethodDecorator & ClassDecorator =>
  SetMetadata(THROTTLE_POLICY, policy);

export const SkipThrottle = (): MethodDecorator & ClassDecorator =>
  SetMetadata(SKIP_THROTTLE, true);
