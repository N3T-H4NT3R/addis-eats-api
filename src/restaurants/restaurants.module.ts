import { Module } from '@nestjs/common';
import { RestaurantsController } from './restaurants.controller';
import { RestaurantsService } from './restaurants.service';
import { InMemoryRestaurantRepository } from './restaurants.repository';
import { restaurantSeed } from './restaurant-seed';
import { RESTAURANT_REPOSITORY } from './restaurants.constants';
import { UploadsModule } from '../uploads/uploads.module';

// No import of OrdersModule. The /restaurants/:id/orders sub-resource is now
// served from the orders module, which imports this one — so the dependency
// runs one way (orders -> restaurants) and the graph stays acyclic.
@Module({
  imports: [UploadsModule],
  controllers: [RestaurantsController],
  providers: [
    RestaurantsService,
    {
      provide: RESTAURANT_REPOSITORY,
      useFactory: () => new InMemoryRestaurantRepository(restaurantSeed),
    },
  ],
  // Both exported so OrdersService (existence/state) and the sub-resource
  // controller (parent validation) can use them without their own copies.
  exports: [RESTAURANT_REPOSITORY, RestaurantsService],
})
export class RestaurantsModule {}
