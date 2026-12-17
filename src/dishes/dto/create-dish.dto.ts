import { IsInt, IsNotEmpty, IsString, Min, Validate } from 'class-validator';
import { IsSantimConstraint } from '../../common/validators/is-santim.validator';

export class CreateDishDto {
  @IsString()
  @IsNotEmpty()
  name!: string;

  // A dish price is an ETB amount carried in santim: a whole, positive number
  // under the sanity ceiling. The reusable santim constraint enforces all
  // three in one place, so the same rule is reused wherever money is sent.
  @Validate(IsSantimConstraint)
  priceSantim!: number;

  @IsInt()
  @Min(1)
  restaurantId!: number;
}
