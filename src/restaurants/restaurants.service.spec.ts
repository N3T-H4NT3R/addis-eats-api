import { NotFoundException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { RestaurantsService } from './restaurants.service';
import { RESTAURANT_REPOSITORY } from './restaurants.constants';
import { InMemoryRestaurantRepository } from './restaurants.repository';
import { restaurantSeed } from './restaurant-seed';

describe('RestaurantsService', () => {
  let service: RestaurantsService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        RestaurantsService,
        {
          provide: RESTAURANT_REPOSITORY,
          useFactory: () => new InMemoryRestaurantRepository(restaurantSeed),
        },
      ],
    }).compile();

    service = module.get<RestaurantsService>(RestaurantsService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  it('finds a restaurant by id', () => {
    expect(service.findOne(1)).toEqual(restaurantSeed[0]);
  });

  it('throws NotFoundException when a restaurant does not exist', () => {
    expect(() => service.findOne(99)).toThrow(NotFoundException);
  });
});
