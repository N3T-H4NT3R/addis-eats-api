import { jest } from '@jest/globals';
import { InMemoryRestaurantRepository } from '../restaurants/restaurants.repository';
import { restaurantSeed } from '../restaurants/restaurant-seed';
import { InMemoryUserRepository } from '../users/users.repository';
import { usersSeed } from '../users/users.seed';
import type { Order } from '../orders/order.types';
import type { MailMessage, MailerService } from './mail/mailer.service';
import { NotificationsService } from './notifications.service';

describe('NotificationsService', () => {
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
  let service: NotificationsService;
  let send: jest.Mock<(message: MailMessage) => Promise<void>>;

  beforeEach(() => {
    send = jest.fn<(message: MailMessage) => Promise<void>>().mockResolvedValue();
    const mailer: MailerService = { send };
    service = new NotificationsService(
      new InMemoryUserRepository(usersSeed),
      new InMemoryRestaurantRepository(restaurantSeed),
      mailer,
    );
  });

  it('renders a readable HTML and text confirmation for the order owner', async () => {
    await service.orderPlaced(order);

    expect(send).toHaveBeenCalledTimes(1);
    const message = send.mock.calls[0][0];
    expect(message.to).toBe('customer@addiseats.test');
    expect(message.subject).toContain('Yod Abyssinia');
    expect(message.subject).toContain('ETB 240.00');
    expect(message.idempotencyKey).toBe('order-confirmed:65');
    expect(message.html).toContain('<!doctype html>');
    expect(message.html).toContain('Selam');
    expect(message.html).toContain('Yod Abyssinia');
    expect(message.html).toContain('Bole');
    expect(message.html).toContain('ETB 240.00');
    expect(message.html.match(/<a\s/g)).toHaveLength(1);
    for (const fact of ['Selam', 'Yod Abyssinia', '#65', 'Bole', 'ETB 240.00']) {
      expect(message.text).toContain(fact);
    }
    expect(message.text).toContain('http://localhost:3000/orders/65');
  });

  it('sends at most once when orderPlaced is called more than once', async () => {
    await Promise.all([service.orderPlaced(order), service.orderPlaced(order)]);
    await service.orderPlaced(order);

    expect(send).toHaveBeenCalledTimes(1);
  });

  it('does not cache a failed send, so a retry can deliver it', async () => {
    send.mockRejectedValueOnce(new Error('mailer unavailable'));

    await expect(service.orderPlaced(order)).rejects.toThrow('mailer unavailable');
    await service.orderPlaced(order);

    expect(send).toHaveBeenCalledTimes(2);
  });

  it('uses the owner address rather than an address from the request', async () => {
    await service.orderPlaced({ ...order, customerId: 2 });
    expect(send.mock.calls[0][0].to).toBe('staff@addiseats.test');
  });
});
