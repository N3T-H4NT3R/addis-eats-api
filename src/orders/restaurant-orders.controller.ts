import {
  Controller,
  ForbiddenException,
  Get,
  Param,
  ParseIntPipe,
  Query,
  Req,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { RestaurantsService } from '../restaurants/restaurants.service';
import { OrdersService } from './orders.service';
import { FindOrdersQueryDto } from './dto/find-orders-query.dto';
import type { Order } from './order.types';
import type { Page } from '../common/page';
import { Roles } from '../common/roles.decorator';
import type { JwtPayload } from '../auth/jwt.strategy';

@ApiTags('Orders')
@ApiBearerAuth('bearer')
@Controller('restaurants')
export class RestaurantOrdersController {
  constructor(
    private readonly restaurants: RestaurantsService,
    private readonly orders: OrdersService,
  ) {}

  @Get(':id/orders')
  @Roles('staff', 'admin')
  @ApiOperation({ summary: 'Get orders of a restaurant' })
  @ApiResponse({ status: 200, description: 'The orders have been successfully retrieved.' })
  @ApiResponse({ status: 404, description: 'Restaurant not found' })
  findOrders(
    @Param('id', ParseIntPipe) id: number,
    @Query() query: FindOrdersQueryDto,
    @Req() request: { user: JwtPayload },
  ): Page<Partial<Order>> {
    if (
      request.user.roles.includes('staff') &&
      !request.user.roles.includes('admin') &&
      request.user.restaurantId !== id
    ) {
      throw new ForbiddenException(
        'Staff can only read orders for their own restaurant',
      );
    }
    this.restaurants.findOne(id);
    return this.orders.findByRestaurant(id, query);
  }
}
