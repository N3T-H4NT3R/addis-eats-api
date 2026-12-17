import { IsInt, IsPositive, Max, Min } from 'class-validator';

// One line of an order. This is the nested DTO: a CreateOrderDto holds an array
// of these, and the two-decorator rule below is what makes class-validator
// descend into each item at all.
export class OrderLineDto {
  @IsInt()
  @IsPositive()
  dishId!: number;

  @IsInt()
  @Min(1)
  @Max(20)
  quantity!: number;
}
