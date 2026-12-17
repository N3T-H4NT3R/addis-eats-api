import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Query,
  Res,
  UploadedFile,
  UseInterceptors,
  ForbiddenException,
  Req,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import type { Response } from 'express';
import type { Express } from 'express';
import { CreateDishDto } from './dto/create-dish.dto';
import { ListDishesQueryDto } from './dto/list-dishes-query.dto';
import { DishesService } from './dishes.service';
import type { Dish } from './dish.types';
import { ApiBearerAuth, ApiConsumes, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { ImageUploadPolicy } from '../uploads/image-upload-policy.decorator';
import { createImageFilePipe } from '../uploads/image-file.pipe';
import { MAX_IMAGE_SIZE } from '../uploads/image-upload.service';
import type { Page } from '../common/page';
import { Roles } from '../common/roles.decorator';
import { CheckDishPolicy } from './dish-policy.decorator';
import { UpdateDishDto } from './dto/update-dish.dto';
import { Public } from '../common/public.decorator';
import type { JwtPayload } from '../auth/jwt.strategy';

@ApiTags('Dishes')
@ApiBearerAuth('bearer')
@Controller('dishes')
export class DishesController {
  constructor(private readonly dishes: DishesService) {}

  @Get()
  @Public()
  @ApiOperation({ summary: 'Get all dishes' })
  @ApiResponse({ status: 200, description: 'List of dishes' })
  findAll(@Query() query: ListDishesQueryDto): Page<Dish> {
    return this.dishes.findAll(query.restaurantId, query.limit, query.offset);
  }

  @Get(':id')
  @Public()
  @ApiOperation({ summary: 'Get dish by ID' })
  @ApiResponse({ status: 200, description: 'The dish with the given ID' })
  findOne(@Param('id', ParseIntPipe) id: number): Dish {
    return this.dishes.find(id);
  }

  @Post()
  @HttpCode(HttpStatus.CREATED)
  @Roles('staff', 'admin')
  @ApiOperation({ summary: 'Create a new dish' })
  @ApiResponse({ status: 201, description: 'The created dish' })
  create(
    @Body() dto: CreateDishDto,
    @Res({ passthrough: true }) res: Response,
    @Req() request: { user: JwtPayload },
  ): Dish {
    if (
      request.user.roles.includes('staff') &&
      !request.user.roles.includes('admin') &&
      request.user.restaurantId !== dto.restaurantId
    ) {
      throw new ForbiddenException(
        'Staff can only create dishes for their own restaurant',
      );
    }
    const dish = this.dishes.create(dto);
    res.setHeader('Location', `/api/v1/dishes/${dish.id}`);
    return dish;
  }

  @Patch(':id')
  @Roles('staff', 'admin')
  @CheckDishPolicy()
  @ApiOperation({ summary: 'Update a dish' })
  @ApiResponse({ status: 200, description: 'The dish was updated' })
  @ApiResponse({ status: 403, description: 'Dish edit is not allowed' })
  @ApiResponse({ status: 404, description: 'Dish not found' })
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateDishDto,
  ): Dish {
    return this.dishes.update(id, dto);
  }

  @Post(':id/image')
  @ImageUploadPolicy('dish')
  @UseInterceptors(FileInterceptor('file', { limits: { fileSize: MAX_IMAGE_SIZE, files: 1 } }))
  @ApiConsumes('multipart/form-data')
  @ApiOperation({ summary: 'Upload or replace a dish image' })
  @ApiResponse({ status: 201, description: 'Image and thumbnail saved' })
  @ApiResponse({ status: 422, description: 'Invalid image content' })
  replaceImage(
    @Param('id', ParseIntPipe) id: number,
    @UploadedFile(createImageFilePipe()) file: Express.Multer.File,
  ): Promise<Dish> {
    return this.dishes.replaceImage(id, file);
  }
}
