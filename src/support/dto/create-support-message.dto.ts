import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsString, Length, MaxLength } from 'class-validator';

export class CreateSupportMessageDto {
  @ApiProperty({ minLength: 5, maxLength: 2000 })
  @IsString()
  @Length(5, 2000)
  message!: string;

  @ApiPropertyOptional({ maxLength: 100, description: 'Redacted before triage; never stored or sent to the classifier.' })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  customerName?: string;

  @ApiPropertyOptional({ maxLength: 32, description: 'Redacted before triage; never stored or sent to the classifier.' })
  @IsOptional()
  @IsString()
  @MaxLength(32)
  phone?: string;
}