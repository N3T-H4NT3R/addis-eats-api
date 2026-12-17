import { ApiProperty } from '@nestjs/swagger';
import { IsEnum, IsNumber, Max, Min } from 'class-validator';
import { TRIAGE_CATEGORIES, type TriageCategory } from '../triage.types';

export class TriageResultDto {
  @ApiProperty({ enum: TRIAGE_CATEGORIES })
  @IsEnum(TRIAGE_CATEGORIES)
  category!: TriageCategory;

  @ApiProperty({ minimum: 0, maximum: 1 })
  @IsNumber()
  @Min(0)
  @Max(1)
  confidence!: number;
}