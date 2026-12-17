import { jest } from '@jest/globals';
import type { Queue } from 'bullmq';
import type { NotificationsQueueProducer } from './notifications-queue.producer';
import { OrphanSweepScheduler } from './orphan-sweep.scheduler';
import { NotificationsProcessor } from './notifications.processor';
import type { NotificationsService } from '../notifications.service';
import type { SupportMessagesService } from '../../support/support-messages.service';
import type { NotificationJobData } from './notifications-queue.types';
import type Redis from 'ioredis';

describe('orphan sweep scheduling', () => {
  it('enqueues a date-keyed sweep in the Addis Ababa timezone', async () => {
    const enqueueOrphanSweep = jest
      .fn<(date: string) => Promise<{ id: string }>>()
      .mockResolvedValue({ id: 'sweep-orphans-2026-12-08' });
    const scheduler = new OrphanSweepScheduler({
      enqueueOrphanSweep,
    } as unknown as NotificationsQueueProducer);

    await scheduler.enqueueWeeklySweep();

    expect(enqueueOrphanSweep).toHaveBeenCalledWith(
      expect.stringMatching(/^\d{4}-\d{2}-\d{2}$/),
    );
  });

  it('performs cleanup in the worker when the sweep job runs', async () => {
    const clean = jest
      .fn<(grace: number, limit: number, type: 'completed' | 'failed') => Promise<string[]>>()
      .mockResolvedValue([]);
    const processor = new NotificationsProcessor(
      {} as NotificationsService,
      {} as SupportMessagesService,
      { clean } as unknown as Queue<NotificationJobData>,
      {} as Redis,
    );
    const job = {
      name: 'sweep-orphans',
      id: 'sweep-orphans-2026-12-08',
      data: { kind: 'sweep-orphans', scheduledFor: '2026-12-08' },
      attemptsMade: 0,
    } as never;

    await processor.process(job);

    expect(clean).toHaveBeenNthCalledWith(1, 7 * 24 * 60 * 60 * 1_000, 1_000, 'completed');
    expect(clean).toHaveBeenNthCalledWith(2, 30 * 24 * 60 * 60 * 1_000, 1_000, 'failed');
  });
});
