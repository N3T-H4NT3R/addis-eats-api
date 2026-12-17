import { Module } from '@nestjs/common';
import { OrdersController } from './orders.controller';
import { RestaurantOrdersController } from './restaurant-orders.controller';
import { OrdersService } from './orders.service';
import { InMemoryOrderRepository } from './orders.repository';
import { ordersSeed } from './orders.seed';
import { ORDER_REPOSITORY } from './orders.constants';
import { RestaurantsModule } from '../restaurants/restaurants.module';
import { RESTAURANT_REPOSITORY } from '../restaurants/restaurants.constants';
import { DishesModule } from '../dishes/dishes.module';
import { DISH_REPOSITORY } from '../dishes/dishes.constants';
import type { OrderRepository } from './orders.repository';
import type { RestaurantRepository } from '../restaurants/restaurants.repository';
import type { DishRepository } from '../dishes/dishes.repository';
import { PinoLogger } from 'nestjs-pino';
import { OrderPolicy } from './order-policy';
import { OrderPolicyGuard } from './order-policy.guard';
import { NotificationsModule } from '../notifications/notifications.module';
import { NotificationsService } from '../notifications/notifications.service';
import { JwtModule } from '@nestjs/jwt';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { OrdersGateway } from './orders.gateway';
import { WsAuthService } from './ws-auth';

// Orders depend on restaurants (existence/state) and dishes
// (relationship/price), so the dependency runs orders -> {restaurants, dishes}.
@Module({
  imports: [RestaurantsModule, DishesModule, NotificationsModule, JwtModule.register({})],
  controllers: [OrdersController, RestaurantOrdersController],
  providers: [
    {
      provide: ORDER_REPOSITORY,
      useFactory: () => new InMemoryOrderRepository(ordersSeed),
    },
    {
      provide: OrdersService,
      useFactory: (
        orderRepository: OrderRepository,
        restaurantRepository: RestaurantRepository,
        dishRepository: DishRepository,
        logger: PinoLogger,
        notifications: NotificationsService,
        events: EventEmitter2,
      ) =>
        new OrdersService(
          orderRepository,
          restaurantRepository,
          dishRepository,
          logger,
          notifications,
          events,
        ),
      inject: [
        ORDER_REPOSITORY,
        RESTAURANT_REPOSITORY,
        DISH_REPOSITORY,
        PinoLogger,
        NotificationsService,
        EventEmitter2,
      ],
    },
    OrderPolicy,
    OrderPolicyGuard,
    WsAuthService,
    OrdersGateway,
  ],
  exports: [OrdersService, OrderPolicy, OrderPolicyGuard],
})
export class OrdersModule {}
