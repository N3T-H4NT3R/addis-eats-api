import { Module } from '@nestjs/common';
import { NotificationsModule } from '../notifications.module';
import { NotificationsQueueModule } from './notifications-queue.module';
import { NotificationsProcessor } from './notifications.processor';
import { SupportMessagesModule } from '../../support/support-messages.module';
import { OrderStatusQueueListener } from './order-status.queue-listener';

@Module({
  imports: [NotificationsQueueModule, NotificationsModule, SupportMessagesModule],
  providers: [NotificationsProcessor, OrderStatusQueueListener],
})
export class NotificationsJobsModule {}
