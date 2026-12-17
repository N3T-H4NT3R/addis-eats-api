import type { CreateDishDto } from './dto/create-dish.dto';
import { DishNotFoundError } from './dish.errors';
import { RestaurantNotFoundError } from '../restaurants/restaurants.errors';
import type { DishRepository } from './dishes.repository';
import type { RestaurantRepository } from '../restaurants/restaurants.repository';
import type { Dish } from './dish.types';
import type { Express } from 'express';
import type { ImageUploadService } from '../uploads/image-upload.service';
import { paginate, type Page } from '../common/page';
import type { UpdateDishDto } from './dto/update-dish.dto';
import { BadRequestException } from '@nestjs/common';
import type { EventEmitter2 } from '@nestjs/event-emitter';
import { DISH_UPDATED_EVENT } from './dish.events';

export class DishesService {
  constructor(
    private readonly repository: DishRepository,
    private readonly restaurants: RestaurantRepository,
    private readonly imageUploads?: ImageUploadService,
    private readonly events?: EventEmitter2,
  ) {}

  findAll(
    restaurantId?: number,
    limit: number = 20,
    offset: number = 0,
  ): Page<Dish> {
    const rows =
      restaurantId === undefined
        ? this.repository.all()
        : this.repository.byRestaurantId(restaurantId);
    return paginate(rows, limit, offset);
  }

  find(id: number): Dish {
    const dish = this.repository.byId(id);

    if (!dish) {
      throw new DishNotFoundError(id);
    }

    return dish;
  }

  create(dto: CreateDishDto): Dish {
    if (!this.restaurants.byId(dto.restaurantId)) {
      throw new RestaurantNotFoundError(dto.restaurantId);
    }

    return this.repository.create({
      name: dto.name,
      priceSantim: dto.priceSantim,
      restaurantId: dto.restaurantId,
    });
  }

  update(id: number, dto: UpdateDishDto): Dish {
    this.find(id);
    if (dto.name === undefined && dto.priceSantim === undefined) {
      throw new BadRequestException('Provide a name or priceSantim');
    }
    const updated = this.repository.update(id, dto);
    if (!updated) {
      throw new DishNotFoundError(id);
    }
    this.events?.emit(DISH_UPDATED_EVENT, {
      dish: { ...updated },
      occurredAt: new Date().toISOString(),
    });
    return updated;
  }

  async replaceImage(id: number, file: Express.Multer.File): Promise<Dish> {
    const dish = this.find(id);
    if (!this.imageUploads) throw new Error('Image upload service is not configured');
    await this.imageUploads.replace(
      file,
      [dish.imageKey, dish.thumbnailKey],
      (keys) => this.repository.setImageKeys(id, keys),
    );
    return this.find(id);
  }
}
