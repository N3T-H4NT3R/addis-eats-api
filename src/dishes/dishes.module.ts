import { Module } from '@nestjs/common';
import { DishesController } from './dishes.controller';
import { RestaurantDishesController } from './restaurant-dishes.controller';
import { DishesService } from './dishes.service';
import { InMemoryDishRepository } from './dishes.repository';
import { dishesSeed } from './dishes.seed';
import { DISH_REPOSITORY } from './dishes.constants';
import { RestaurantsModule } from '../restaurants/restaurants.module';
import { RESTAURANT_REPOSITORY } from '../restaurants/restaurants.constants';
import type { DishRepository } from './dishes.repository';
import type { RestaurantRepository } from '../restaurants/restaurants.repository';
import { UploadsModule } from '../uploads/uploads.module';
import { ImageUploadService } from '../uploads/image-upload.service';
import { JwtModule } from '@nestjs/jwt';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { DishesGateway } from './dishes.gateway';
import { DishesWsAuthService } from './ws-auth';

@Module({
  imports: [RestaurantsModule, UploadsModule, JwtModule.register({})],
  controllers: [DishesController, RestaurantDishesController],
  providers: [
    {
      provide: DISH_REPOSITORY,
      useFactory: () => new InMemoryDishRepository(dishesSeed),
    },
    {
      provide: DishesService,
      useFactory: (
        dishRepository: DishRepository,
        restaurantRepository: RestaurantRepository,
        imageUploads: ImageUploadService,
        events: EventEmitter2,
      ) =>
        new DishesService(
          dishRepository,
          restaurantRepository,
          imageUploads,
          events,
        ),
      inject: [
        DISH_REPOSITORY,
        RESTAURANT_REPOSITORY,
        ImageUploadService,
        EventEmitter2,
      ],
    },
    DishesWsAuthService,
    DishesGateway,
  ],
  // Exported so OrdersService can resolve dish ids and prices when it creates
  // an order — without a second instance of the repository.
  exports: [DISH_REPOSITORY],
})
export class DishesModule {}
