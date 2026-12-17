import { ApiProperty } from '@nestjs/swagger';
import { TriageResultDto } from './triage-result.dto';
import type { SupportMessageStatus } from '../triage.types';

export class SupportMessageResponseDto {
  @ApiProperty()
  id!: string;

  @ApiProperty({ enum: ['PENDING', 'CLASSIFIED', 'FALLBACK'] })
  status!: SupportMessageStatus;

  @ApiProperty({ type: TriageResultDto, nullable: true })
  result!: TriageResultDto | null;

  @ApiProperty({ format: 'date-time' })
  createdAt!: string;
}