import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Query,
  Req,
  Res,
} from '@nestjs/common';
import type { Request, Response } from 'express';
import { OrdersService } from './orders.service';
import { CreateOrderDto } from './dto/create-order.dto';
import { FindOrdersQueryDto } from './dto/find-orders-query.dto';
import { UpdateStatusDto } from './dto/update-status.dto';
import type { Order } from './order.types';
import type { Page } from '../common/page';
import { ParseAreaPipe } from '../common/parse-area.pipe';
import type { Area } from './order.types';
import { Roles } from '../common/roles.decorator';
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import type { JwtPayload } from '../auth/jwt.strategy';
import { CheckPolicy } from './order-policy.decorator';

@ApiTags('Orders')
@ApiBearerAuth('access-token')
@Controller('orders')
export class OrdersController {
  constructor(private readonly orders: OrdersService) {}

  @Get()
  @Roles('customer', 'staff', 'admin', 'courier')
  @ApiOperation({ summary: 'Get all orders' })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Returns a paginated list of orders.',
  })
  @ApiResponse({
    status: HttpStatus.BAD_REQUEST,
    description: 'Invalid query parameters.',
  })
  findAll(
    @Query() query: FindOrdersQueryDto,
    @Req() request: Request & { user: JwtPayload },
    @Query('area', ParseAreaPipe) area?: Area,
  ): Page<Partial<Order>> {
    if (area !== undefined) {
      query.area = [area];
    }
    return this.orders.findAll(query, request.user);
  }

  @Get(':id')
  @Roles('customer', 'staff', 'admin', 'courier')
  @CheckPolicy('read')
  @ApiOperation({ summary: 'Get order by ID' })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Returns the order with the given ID.',
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: 'Order not found.',
  })
  findOne(@Req() request: Request & { order: Order }): Order {
    return request.order;
  }

  @Post()
  @Roles('customer', 'staff', 'admin')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Create a new order' })
  @ApiResponse({
    status: HttpStatus.CREATED,
    description: 'The order has been successfully created.',
  })
  @ApiResponse({
    status: HttpStatus.BAD_REQUEST,
    description: 'Invalid order data.',
  })
  create(
    @Body() dto: CreateOrderDto,
    @Res({ passthrough: true }) res: Response,
    @Req() request: Request & { user: JwtPayload },
  ): Order {
    const order = this.orders.create(dto, request.user.sub);
    res.setHeader('Location', `/api/v1/orders/${order.id}`);
    return order;
  }

  @Patch(':id/status')
  @Roles('customer', 'staff', 'admin', 'courier')
  @CheckPolicy('updateStatus')
  @ApiOperation({ summary: 'Update order status' })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'The order status has been successfully updated.',
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: 'Order not found.',
  })
  updateStatus(
    @Body() dto: UpdateStatusDto,
    @Req() request: Request & { order: Order },
  ): Order {
    return this.orders.updateStatusForOrder(request.order, dto.status);
  }

  @Patch(':id/cancel')
  @Roles('customer', 'staff', 'admin', 'courier')
  @CheckPolicy('cancel')
  @ApiOperation({ summary: 'Cancel an order' })
  @ApiResponse({ status: HttpStatus.OK, description: 'The order was cancelled.' })
  cancel(@Req() request: Request & { order: Order }): Order {
    return this.orders.cancelForOrder(request.order);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Delete order' })
  @ApiResponse({
    status: HttpStatus.NO_CONTENT,
    description: 'The order has been successfully deleted.',
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: 'Order not found.',
  })
  @Roles('admin')
  remove(@Param('id', ParseIntPipe) id: number): void {
    this.orders.remove(id);
  }
}
