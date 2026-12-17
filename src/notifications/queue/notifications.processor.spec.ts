import { jest } from '@jest/globals';
import type { Job, Queue } from 'bullmq';
import type Redis from 'ioredis';
import type { Order } from '../../orders/order.types';
import type { NotificationsService } from '../notifications.service';
import type { SupportMessagesService } from '../../support/support-messages.service';
import { NotificationsProcessor } from './notifications.processor';
import { NotificationsQueueProducer } from './notifications-queue.producer';
import type { NotificationJobData } from './notifications-queue.types';

const order: Order = {
  id: 65,
  customer: 'Selam',
  area: 'Bole',
  status: 'PENDING',
  restaurantId: 1,
  totalSantim: 24000,
  lines: [{ dishId: 1, quantity: 2, unitPriceSantim: 12000 }],
  customerId: 1,
};

describe('notification queue', () => {
  it('uses a stable jobId, five attempts, and exponential backoff for confirmations', async () => {
    const add = jest.fn<(name: string, data: NotificationJobData, options: object) => Promise<Job<NotificationJobData>>>();
    const producer = new NotificationsQueueProducer({ add } as unknown as Queue<NotificationJobData>);

    await producer.enqueueOrderConfirmation(order);

    expect(add).toHaveBeenCalledWith(
      'order-confirmation',
      { kind: 'order-confirmation', order },
      expect.objectContaining({
        jobId: 'order-confirmed-65',
        attempts: 5,
        backoff: { type: 'exponential', delay: 2_000 },
      }),
    );
  });

  it('writes a worker idempotency mark and sends a duplicate only once', async () => {
    const marks = new Map<string, string>();
    const redis = {
      get: jest.fn<(key: string) => Promise<string | null>>(async (key) => marks.get(key) ?? null),
      set: jest.fn(async (key: string, value: string, ...args: (string | number)[]) => {
        if (args.includes('NX') && marks.has(key)) return null;
        marks.set(key, value);
        return 'OK';
      }),
      eval: jest.fn(async (_script: string, _keyCount: number, key: string, token: string) => {
        if (marks.get(key) === token) marks.delete(key);
        return 1;
      }),
    } as unknown as Redis;
    const sendOrderConfirmation = jest.fn<() => Promise<void>>().mockResolvedValue();
    const processor = new NotificationsProcessor(
      { sendOrderConfirmation } as unknown as NotificationsService,
      {} as SupportMessagesService,
      {} as Queue<NotificationJobData>,
      redis,
    );
    const job = {
      name: 'order-confirmation',
      id: 'order-confirmed-65',
      data: { kind: 'order-confirmation', order },
      attemptsMade: 0,
    } as Job<NotificationJobData>;

    await processor.process(job);
    await processor.process(job);

    expect(sendOrderConfirmation).toHaveBeenCalledTimes(1);
    expect(marks.get('notification:sent:order-confirmed:65')).toBe('1');
  });

  it('does not leave a success marker when the mailer fails, allowing retry', async () => {
    const marks = new Map<string, string>();
    const redis = {
      get: jest.fn<(key: string) => Promise<string | null>>(async (key) => marks.get(key) ?? null),
      set: jest.fn(async (key: string, value: string, ...args: (string | number)[]) => {
        if (args.includes('NX') && marks.has(key)) return null;
        marks.set(key, value);
        return 'OK';
      }),
      eval: jest.fn(async (_script: string, _keyCount: number, key: string, token: string) => {
        if (marks.get(key) === token) marks.delete(key);
        return 1;
      }),
    } as unknown as Redis;
    const sendOrderConfirmation = jest
      .fn<() => Promise<void>>()
      .mockRejectedValueOnce(new Error('mailer unavailable'))
      .mockResolvedValue();
    const processor = new NotificationsProcessor(
      { sendOrderConfirmation } as unknown as NotificationsService,
      {} as SupportMessagesService,
      {} as Queue<NotificationJobData>,
      redis,
    );
    const job = {
      name: 'order-confirmation',
      id: 'order-confirmed-65',
      data: { kind: 'order-confirmation', order },
      attemptsMade: 0,
    } as Job<NotificationJobData>;

    await expect(processor.process(job)).rejects.toThrow('mailer unavailable');
    await processor.process(job);

    expect(sendOrderConfirmation).toHaveBeenCalledTimes(2);
    expect(marks.get('notification:sent:order-confirmed:65')).toBe('1');
  });
});
