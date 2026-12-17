import { Inject, Injectable, Optional } from '@nestjs/common';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { formatEtb } from '../common/format-etb';
import { RESTAURANT_REPOSITORY } from '../restaurants/restaurants.constants';
import type { RestaurantRepository } from '../restaurants/restaurants.repository';
import { USER_REPOSITORY } from '../users/users.constants';
import type { UserRepository } from '../users/users.repository';
import type { Order } from '../orders/order.types';
import { MAILER_SERVICE } from './mail/mailer.service';
import type { MailerService } from './mail/mailer.service';
import { NotificationsQueueProducer } from './queue/notifications-queue.producer';
import { appConfig } from '../config/app.config';

type TemplateValues = Record<string, string>;

@Injectable()
export class NotificationsService {
  private readonly sentNotificationKeys = new Set<string>();
  private readonly inFlightNotifications = new Map<string, Promise<void>>();

  constructor(
    @Inject(USER_REPOSITORY) private readonly users: UserRepository,
    @Inject(RESTAURANT_REPOSITORY)
    private readonly restaurants: RestaurantRepository,
    @Inject(MAILER_SERVICE) private readonly mailer: MailerService,
    @Optional() private readonly jobs?: NotificationsQueueProducer,
  ) {}

  async orderPlaced(order: Order, requestId?: string): Promise<void> {
    if (this.jobs) {
      await this.jobs.enqueueOrderConfirmation(order, requestId);
      return;
    }
    await this.sendOrderConfirmation(order);
  }

  async sendOrderConfirmation(order: Order): Promise<void> {
    const idempotencyKey = `order-confirmed:${order.id}`;
    if (this.sentNotificationKeys.has(idempotencyKey)) return;
    const inFlight = this.inFlightNotifications.get(idempotencyKey);
    if (inFlight) return inFlight;

    const sending = this.deliverOrderConfirmation(order, idempotencyKey);
    this.inFlightNotifications.set(idempotencyKey, sending);
    try {
      await sending;
      this.sentNotificationKeys.add(idempotencyKey);
    } finally {
      this.inFlightNotifications.delete(idempotencyKey);
    }
  }

  private async deliverOrderConfirmation(
    order: Order,
    idempotencyKey: string,
  ): Promise<void> {
    if (order.customerId === undefined) return;
    const owner = this.users.findById(order.customerId);
    if (!owner) throw new Error(`Owner for order ${order.id} was not found.`);

    const restaurant = this.restaurants.byId(order.restaurantId);
    if (!restaurant) throw new Error(`Restaurant for order ${order.id} was not found.`);

    const baseUrl = appConfig.appUrl.replace(/\/+$/, '');
    const values: TemplateValues = {
      customerName: order.customer,
      restaurantName: restaurant.name,
      orderId: String(order.id),
      area: order.area,
      totalEtb: formatEtb(order.totalSantim),
      orderUrl: `${baseUrl}/orders/${order.id}`,
    };
    const [htmlTemplate, textTemplate] = await Promise.all([
      this.readTemplate('order-confirmed.html'),
      this.readTemplate('order-confirmed.txt'),
    ]);
    const subject = `${restaurant.name} order confirmed — ${formatEtb(order.totalSantim)}`;

    await this.mailer.send({
      to: owner.email,
      subject,
      html: this.render(
        htmlTemplate,
        Object.fromEntries(
          Object.entries(values).map(([key, value]) => [key, this.escapeHtml(value)]),
        ),
      ),
      text: this.render(textTemplate, values),
      idempotencyKey,
    });
  }

  private render(template: string, values: TemplateValues): string {
    return Object.entries(values).reduce(
      (rendered, [key, value]) => rendered.replaceAll(`{{${key}}}`, value),
      template,
    );
  }

  private async readTemplate(filename: string): Promise<string> {
    const directories = [
      join(process.cwd(), 'src', 'notifications', 'templates'),
      join(process.cwd(), 'dist', 'notifications', 'templates'),
    ];
    for (const directory of directories) {
      try {
        return await readFile(join(directory, filename), 'utf8');
      } catch (error) {
        if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error;
      }
    }
    throw new Error(`Notification template ${filename} was not found.`);
  }

  private escapeHtml(value: string): string {
    return value.replace(/[&<>"']/g, (character) => {
      const escaped: Record<string, string> = {
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#39;',
      };
      return escaped[character] ?? character;
    });
  }
}
