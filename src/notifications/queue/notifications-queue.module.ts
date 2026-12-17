import { BullModule } from '@nestjs/bullmq';
import { Module } from '@nestjs/common';
import { ScheduleModule } from '@nestjs/schedule';
import { NotificationsQueueProducer } from './notifications-queue.producer';
import { NOTIFICATIONS_QUEUE } from './notifications-queue.constants';
import { OrphanSweepScheduler } from './orphan-sweep.scheduler';
import Redis from 'ioredis';
import type { OnModuleDestroy } from '@nestjs/common';
import { appConfig } from '../../config/app.config';

export const NOTIFICATIONS_REDIS = Symbol('NOTIFICATIONS_REDIS');

class NotificationsRedisClient implements OnModuleDestroy {
  readonly client = new Redis(appConfig.redisUrl, {
    maxRetriesPerRequest: null,
  });

  async onModuleDestroy(): Promise<void> {
    await this.client.quit();
  }
}

function redisConnection() {
  const url = new URL(appConfig.redisUrl);
  const database = url.pathname.length > 1 ? Number(url.pathname.slice(1)) : 0;
  return {
    host: url.hostname,
    port: Number(url.port || (url.protocol === 'rediss:' ? 6380 : 6379)),
    ...(url.username ? { username: decodeURIComponent(url.username) } : {}),
    ...(url.password ? { password: decodeURIComponent(url.password) } : {}),
    ...(Number.isInteger(database) && database >= 0 ? { db: database } : {}),
    ...(url.protocol === 'rediss:' ? { tls: {} } : {}),
    maxRetriesPerRequest: null,
  };
}

@Module({
  imports: [
    ScheduleModule.forRoot(),
    BullModule.forRoot({ connection: redisConnection() }),
    BullModule.registerQueue({ name: NOTIFICATIONS_QUEUE }),
  ],
  providers: [
    NotificationsQueueProducer,
    OrphanSweepScheduler,
    NotificationsRedisClient,
    {
      provide: NOTIFICATIONS_REDIS,
      useFactory: (redis: NotificationsRedisClient) => redis.client,
      inject: [NotificationsRedisClient],
    },
  ],
  exports: [BullModule, NotificationsQueueProducer, NOTIFICATIONS_REDIS],
})
export class NotificationsQueueModule {}
