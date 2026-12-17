import { Test, TestingModule } from '@nestjs/testing';
import { RestaurantsController } from './restaurants.controller';
import { RestaurantsService } from './restaurants.service';
import { OrdersService } from '../orders/orders.service';

describe('RestaurantsController', () => {
  let controller: RestaurantsController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [RestaurantsController],
      providers: [
        {
          provide: RestaurantsService,
          useValue: {
            findAll: () => ({ items: [], total: 0, limit: 20, offset: 0 }),
            findOne: () => undefined,
          },
        },
        {
          provide: OrdersService,
          useValue: {
            findByRestaurant: () => ({
              items: [],
              total: 0,
              limit: 20,
              offset: 0,
            }),
          },
        },
      ],
    }).compile();

    controller = module.get<RestaurantsController>(RestaurantsController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
