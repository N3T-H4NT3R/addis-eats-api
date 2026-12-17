import { Transform, Type } from 'class-transformer';
import { IsIn, IsInt, IsOptional, Max, Min } from 'class-validator';
import { IsSort, toArray } from '../../common/query';
import {
  ORDER_FIELDS,
  ORDER_SORT_FIELDS,
  ORDER_STATUSES,
  type Area,
  type OrderField,
  type OrderStatus,
} from '../order.types';

export class FindOrdersQueryDto {
  // Equality, or several values comma-separated: ?status=PENDING,PREPARING
  @IsOptional()
  @Transform(({ value }) => toArray(value))
  @IsIn([...ORDER_STATUSES], { each: true })
  status?: OrderStatus[];

  // Equality is handled by ParseAreaPipe on the controller parameter.
  @IsOptional()
  area?: Area[];

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(50)
  limit: number = 20;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  offset: number = 0;

  // Comma-separated, leading `-` for descending: ?sort=area,-totalSantim
  @IsOptional()
  @IsSort([...ORDER_SORT_FIELDS])
  sort?: string;

  // Sparse fieldset: ?fields=id,area,totalSantim
  @IsOptional()
  @Transform(({ value }) => toArray(value))
  @IsIn([...ORDER_FIELDS], { each: true })
  fields?: OrderField[];
}
