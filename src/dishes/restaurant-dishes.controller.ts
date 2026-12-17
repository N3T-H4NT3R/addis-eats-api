import { Controller, Get, Param, ParseIntPipe, Query } from '@nestjs/common';
import { ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { Public } from '../common/public.decorator';
import { RestaurantsService } from '../restaurants/restaurants.service';
import { DishNotOnMenuError } from './dish.errors';
import type { Dish } from './dish.types';
import { DishesService } from './dishes.service';
import { ListDishesQueryDto } from './dto/list-dishes-query.dto';
import type { Page } from '../common/page';

@ApiTags('Dishes')
@Controller('restaurants')
export class RestaurantDishesController {
  constructor(
    private readonly restaurants: RestaurantsService,
    private readonly dishes: DishesService,
  ) {}

  @Get(':id/dishes')
  @Public()
  @ApiOperation({ summary: 'Get dishes of a restaurant' })
  @ApiResponse({ status: 200, description: 'The restaurant dishes were retrieved.' })
  @ApiResponse({ status: 404, description: 'Restaurant not found' })
  findDishes(
    @Param('id', ParseIntPipe) id: number,
    @Query() query: ListDishesQueryDto,
  ): Page<Dish> {
    this.restaurants.findOne(id);
    return this.dishes.findAll(id, query.limit, query.offset);
  }

  @Get(':id/dishes/:dishId')
  @Public()
  @ApiOperation({ summary: 'Get a dish from a restaurant menu' })
  @ApiResponse({ status: 200, description: 'The restaurant dish was retrieved.' })
  @ApiResponse({ status: 404, description: 'Restaurant or dish not found' })
  @ApiResponse({ status: 422, description: 'Dish does not belong to this restaurant' })
  findDish(
    @Param('id', ParseIntPipe) id: number,
    @Param('dishId', ParseIntPipe) dishId: number,
  ): Dish {
    this.restaurants.findOne(id);
    const dish = this.dishes.find(dishId);
    if (dish.restaurantId !== id) {
      throw new DishNotOnMenuError(dishId, id);
    }
    return dish;
  }
}
