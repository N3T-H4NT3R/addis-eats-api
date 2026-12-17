import { MiddlewareConsumer, Module, NestModule } from '@nestjs/common';
import { APP_FILTER, APP_GUARD, APP_INTERCEPTOR } from '@nestjs/core';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { RestaurantsModule } from './restaurants/restaurants.module';
import { DishesModule } from './dishes/dishes.module';
import { PaymentsModule } from './payments/payments.module';
import { OrdersModule } from './orders/orders.module';
import { DevController } from './common/dev/dev.controller';
import { RequestIdMiddleware } from './common/request-id.middleware';
import { RolesGuard } from './common/roles.guard';
import { LoggingInterceptor } from './common/logging.interceptor';
import { TimeoutInterceptor } from './common/timeout.interceptor';
import { LoggerModule } from 'nestjs-pino';
import { createLoggerConfig } from './common/logger.config';
import { AllExceptionsFilter } from './common/filters/all-exceptions.filter';
import { AuthModule } from './auth/auth.module';
import { JwtAuthGuard } from './auth/jwt-auth.guard';
import { OrderPolicyGuard } from './orders/order-policy.guard';
import { ThrottleGuard } from './common/throttle.guard';
import { ImageUploadPolicyGuard } from './uploads/image-upload-policy.guard';
import { EventEmitterModule } from '@nestjs/event-emitter';
import { SupportMessagesModule } from './support/support-messages.module';
import { NotificationsJobsModule } from './notifications/queue/notifications-jobs.module';
import { EventLoopLagService } from './common/event-loop-lag.service';
import { DishPolicy } from './dishes/dish-policy';
import { DishPolicyGuard } from './dishes/dish-policy.guard';

@Module({
  imports: [
    LoggerModule.forRoot(createLoggerConfig()),
    EventEmitterModule.forRoot(),
    AuthModule,
    RestaurantsModule,
    DishesModule,
    PaymentsModule,
    OrdersModule,
    SupportMessagesModule,
    NotificationsJobsModule,
  ],
  controllers: [AppController, DevController],
  providers: [
    // Application services and operational metrics.
    AppService,
    EventLoopLagService,

    // Global guards execute in declaration order: authentication, role access,
    // order policy, request throttling, then upload policy.
    JwtAuthGuard,
    RolesGuard,
    OrderPolicyGuard,
    DishPolicy,
    DishPolicyGuard,
    ThrottleGuard,
    ImageUploadPolicyGuard,
    { provide: APP_GUARD, useExisting: JwtAuthGuard },
    { provide: APP_GUARD, useExisting: RolesGuard },
    { provide: APP_GUARD, useExisting: DishPolicyGuard },
    { provide: APP_GUARD, useExisting: OrderPolicyGuard },
    { provide: APP_GUARD, useExisting: ThrottleGuard },
    { provide: APP_GUARD, useExisting: ImageUploadPolicyGuard },

    // Interceptors wrap controller execution after the guards pass.
    LoggingInterceptor,
    TimeoutInterceptor,
    { provide: APP_INTERCEPTOR, useExisting: LoggingInterceptor },
    { provide: APP_INTERCEPTOR, useExisting: TimeoutInterceptor },

    // Final error mapping keeps uncaught failures in the API response shape.
    { provide: APP_FILTER, useClass: AllExceptionsFilter },
  ],
})
export class AppModule implements NestModule {
  configure(consumer: MiddlewareConsumer): void {
    consumer.apply(RequestIdMiddleware).forRoutes('*');
  }
}
