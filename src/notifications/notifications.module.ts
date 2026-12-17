import { Module } from '@nestjs/common';
import { RestaurantsModule } from '../restaurants/restaurants.module';
import { UsersModule } from '../users/users.module';
import { ConsoleMailerService } from './mail/console-mailer.service';
import { MAILER_SERVICE } from './mail/mailer.service';
import { NotificationsService } from './notifications.service';
import { NotificationsQueueModule } from './queue/notifications-queue.module';

@Module({
  imports: [RestaurantsModule, UsersModule, NotificationsQueueModule],
  providers: [
    NotificationsService,
    ConsoleMailerService,
    { provide: MAILER_SERVICE, useExisting: ConsoleMailerService },
  ],
  exports: [NotificationsService],
})
export class NotificationsModule {}
