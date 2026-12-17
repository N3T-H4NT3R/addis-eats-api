import {
  Controller,
  Get,
  Param,
  ParseIntPipe,
  Post,
  Query,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiConsumes, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import type { Express } from 'express';

import { RestaurantsService } from './restaurants.service';
import { ListRestaurantsQueryDto } from './dto/list-restaurants-query.dto';
import type { Restaurant } from './restaurant.types';
import type { Page } from '../common/page';
import { Public } from '../common/public.decorator';
import { Throttle } from '../common/throttle.decorator';
import { ImageUploadPolicy } from '../uploads/image-upload-policy.decorator';
import { createImageFilePipe } from '../uploads/image-file.pipe';
import { MAX_IMAGE_SIZE } from '../uploads/image-upload.service';

@ApiTags('Restaurants')
@Controller('restaurants')
export class RestaurantsController {
  constructor(private readonly restaurants: RestaurantsService) {}

  // The collection.
  @Get()
  @Public()
  @Throttle({ limit: 500, ttl: 60_000, global: false })
  @ApiOperation({ summary: 'List restaurants with pagination and filtering' })
  @ApiResponse({ status: 200, description: 'Restaurants returned successfully' })
  @ApiResponse({ status: 400, description: 'Invalid query parameters' })
  findAll(@Query() query: ListRestaurantsQueryDto): Page<Partial<Restaurant>> {
    return this.restaurants.findAll(query);
  }

  @Get(':id')
  @Public()
  @Throttle({ limit: 500, ttl: 60_000, global: false })
  @ApiOperation({ summary: 'Get restaurant by ID' })
  @ApiResponse({ status: 200, description: 'Successful response' })
  @ApiResponse({ status: 404, description: 'Restaurant not found' })
  findOne(@Param('id', ParseIntPipe) id: number): Restaurant {
    return this.restaurants.findOne(id);
  }

  @Post(':id/image')
  @ImageUploadPolicy('restaurant')
  @UseInterceptors(FileInterceptor('file', { limits: { fileSize: MAX_IMAGE_SIZE, files: 1 } }))
  @ApiConsumes('multipart/form-data')
  @ApiOperation({ summary: 'Upload or replace a restaurant image' })
  @ApiResponse({ status: 201, description: 'Image and thumbnail saved' })
  @ApiResponse({ status: 422, description: 'Invalid image content' })
  replaceImage(
    @Param('id', ParseIntPipe) id: number,
    @UploadedFile(createImageFilePipe()) file: Express.Multer.File,
  ): Promise<Restaurant> {
    return this.restaurants.replaceImage(id, file);
  }
}
