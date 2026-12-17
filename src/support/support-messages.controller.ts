import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Post,
} from '@nestjs/common';
import {
  ApiCreatedResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { Public } from '../common/public.decorator';
import { CreateSupportMessageDto } from './dto/create-support-message.dto';
import { SupportMessageResponseDto } from './dto/support-message-response.dto';
import { SupportMessagesService } from './support-messages.service';

@ApiTags('Support')
@Controller('support-messages')
export class SupportMessagesController {
  constructor(private readonly supportMessages: SupportMessagesService) {}

  @Post()
  @Public()
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Submit a support message for asynchronous triage' })
  @ApiCreatedResponse({
    description: 'Accepted immediately; poll the returned id for classification status.',
    type: SupportMessageResponseDto,
  })
  create(@Body() dto: CreateSupportMessageDto): Promise<SupportMessageResponseDto> {
    return this.supportMessages.accept(dto);
  }

  @Get(':id')
  @Public()
  @ApiOperation({ summary: 'Get a support triage result by its unguessable id' })
  @ApiOkResponse({ type: SupportMessageResponseDto })
  findOne(@Param('id', ParseUUIDPipe) id: string): SupportMessageResponseDto {
    return this.supportMessages.findOne(id);
  }
}