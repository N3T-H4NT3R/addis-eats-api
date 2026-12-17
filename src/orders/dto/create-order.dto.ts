import { Type } from 'class-transformer';
import {
  ArrayNotEmpty,
  IsArray,
  IsBoolean,
  IsIn,
  IsInt,
  IsString,
  Length,
  Min,
  Validate,
  ValidateNested,
} from 'class-validator';
import { IsTeleBirrNumber } from '../../common/validators/is-telebirr-number.validator';
import { ScheduledNeedsTime } from '../../common/validators/scheduled-needs-time.validator';
import { AREAS, type Area } from '../order.types';
import { OrderLineDto } from './order-line.dto';


export class CreateOrderDto {
  @IsString()
  @Length(2, 80)
  customer!: string;

  @IsTeleBirrNumber()
  phone!: string;

  @IsIn([...AREAS])
  area!: Area;

  @IsInt()
  @Min(1)
  restaurantId!: number;

  @IsBoolean()
  isScheduled!: boolean;

  @Type(() => Date)
  @Validate(ScheduledNeedsTime)
  scheduledFor?: Date;

  @IsArray()
  @ArrayNotEmpty()
  @ValidateNested({ each: true })
  @Type(() => OrderLineDto)
  lines!: OrderLineDto[];
}
