import { Test, TestingModule } from '@nestjs/testing';
import { OrdersController } from './orders.controller';
import { OrdersService } from './orders.service';

describe('OrdersController', () => {
  let controller: OrdersController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [OrdersController],
      providers: [
        {
          provide: OrdersService,
          useValue: {
            findAll: () => ({ items: [], total: 0, limit: 20, offset: 0 }),
            findByRestaurant: () => ({
              items: [],
              total: 0,
              limit: 20,
              offset: 0,
            }),
            findOne: () => undefined,
            updateStatus: () => undefined,
            remove: () => undefined,
          },
        },
      ],
    }).compile();

    controller = module.get<OrdersController>(OrdersController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
