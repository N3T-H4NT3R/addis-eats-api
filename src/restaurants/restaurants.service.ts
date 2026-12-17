import { Inject, Injectable, NotFoundException, Optional } from '@nestjs/common';
import { RESTAURANT_REPOSITORY } from './restaurants.constants';
import { paginate, type Page } from '../common/page';
import { compareBySortKeys, parseSort } from '../common/query';
import type { ListRestaurantsQueryDto } from './dto/list-restaurants-query.dto';
import type { RestaurantRepository } from './restaurants.repository';
import type { Restaurant } from './restaurant.types';
import { RESTAURANT_SORT_FIELDS } from './restaurant.types';
import { ImageUploadService } from '../uploads/image-upload.service';
import type { Express } from 'express';

@Injectable()
export class RestaurantsService {
  constructor(
    @Inject(RESTAURANT_REPOSITORY)
    private readonly repository: RestaurantRepository,
    @Optional() private readonly imageUploads?: ImageUploadService,
  ) {}

  findAll(query: ListRestaurantsQueryDto): Page<Partial<Restaurant>> {
    const sortKeys = parseSort(query.sort, RESTAURANT_SORT_FIELDS, 'id');
    const filtered = this.repository.all().filter(
      (restaurant) => query.isOpen === undefined || restaurant.isOpen === query.isOpen,
    );
    const sorted = filtered.sort((a, b) =>
      compareBySortKeys(a, b, sortKeys),
    );
    return paginate(sorted, query.limit, query.offset);
  }

  // Used by sub-resource handlers to validate the parent before answering
  // about its children — an empty array for a missing parent is a lie.
  findOne(id: number): Restaurant {
    const restaurant = this.repository.byId(id);
    if (!restaurant) {
      throw new NotFoundException(`Restaurant ${id} was not found.`);
    }
    return restaurant;
  }

  async replaceImage(id: number, file: Express.Multer.File): Promise<Restaurant> {
    const restaurant = this.findOne(id);
    if (!this.imageUploads) throw new Error('Image upload service is not configured');
    await this.imageUploads.replace(
      file,
      [restaurant.imageKey, restaurant.thumbnailKey],
      (keys) => this.repository.setImageKeys(id, keys),
    );
    return this.findOne(id);
  }
}
