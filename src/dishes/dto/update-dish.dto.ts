import { IsNotEmpty, IsOptional, IsString, Validate } from 'class-validator';
import { IsSantimConstraint } from '../../common/validators/is-santim.validator';

export class UpdateDishDto {
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  name?: string;

  @IsOptional()
  @Validate(IsSantimConstraint)
  priceSantim?: number;
}
