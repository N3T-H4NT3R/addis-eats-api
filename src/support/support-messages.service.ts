import {
  Injectable,
  Logger,
  NotFoundException,
  Inject,
  Optional,
} from '@nestjs/common';
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import type { AiService, AiReply } from './ai/ai-service';
import { AI_SERVICE } from './ai/ai-service';
import { TriageResultDto } from './dto/triage-result.dto';
import type { CreateSupportMessageDto } from './dto/create-support-message.dto';
import type { SupportMessageResponseDto } from './dto/support-message-response.dto';
import {
  SUPPORT_MESSAGE_REPOSITORY,
  TRIAGE_FALLBACK,
  TRIAGE_SYSTEM_PROMPT,
} from './support-messages.constants';
import type {
  SupportMessageRepository,
  StoredSupportMessage,
} from './support-messages.repository';
import { sanitizeMessageForTriage } from './message-sanitizer';
import { NotificationsQueueProducer } from '../notifications/queue/notifications-queue.producer';

@Injectable()
export class SupportMessagesService {
  private readonly logger = new Logger(SupportMessagesService.name);

  constructor(
    @Inject(SUPPORT_MESSAGE_REPOSITORY)
    private readonly repository: SupportMessageRepository,
    @Inject(AI_SERVICE) private readonly ai: AiService,
    @Inject(TRIAGE_SYSTEM_PROMPT) private readonly systemPrompt: string,
    @Optional() private readonly jobs?: NotificationsQueueProducer,
  ) {}

  async accept(dto: CreateSupportMessageDto): Promise<SupportMessageResponseDto> {
    const message = sanitizeMessageForTriage(dto.message, [
      dto.customerName,
      dto.phone,
    ]);
    const created = this.repository.create({
      message,
      status: 'PENDING',
      result: null,
      createdAt: new Date().toISOString(),
    });

    if (this.jobs) {
      await this.jobs.enqueueSupportTriage(created.id, message);
    } else {
      // Unit tests can exercise the service without a Redis-backed module.
      setImmediate(() => {
        void this.processTriage(created.id, message).catch(() => {
          this.repository.complete(created.id, 'FALLBACK', this.fallbackResult());
        });
      });
    }

    return this.toResponse(created);
  }

  findOne(id: string): SupportMessageResponseDto {
    const message = this.repository.byId(id);
    if (!message) throw new NotFoundException('Support message not found');
    return this.toResponse(message);
  }

  async processTriage(id: string, message: string): Promise<void> {
    const startedAt = performance.now();
    let reply: AiReply | undefined;
    let status: 'CLASSIFIED' | 'FALLBACK' = 'CLASSIFIED';
    let result: TriageResultDto;
    let failurePath: string | undefined;

    try {
      reply = await this.ai.classify(message, this.systemPrompt);
      result = await validateTriageResult(reply.content);
    } catch (error) {
      status = 'FALLBACK';
      failurePath = error instanceof InvalidTriageResultError
        ? error.failurePath
        : 'provider_failure_or_timeout';
      result = this.fallbackResult();
    }

    this.repository.complete(id, status, result);
    this.logger.log(
      JSON.stringify({
        event: 'support_triage_completed',
        messageId: id,
        status,
        failurePath,
        latencyMs: Math.round(performance.now() - startedAt),
        promptTokens: reply?.promptTokens ?? 0,
        completionTokens: reply?.completionTokens ?? 0,
      }),
    );
  }

  private fallbackResult(): TriageResultDto {
    return plainToInstance(TriageResultDto, TRIAGE_FALLBACK);
  }

  private toResponse(message: StoredSupportMessage): SupportMessageResponseDto {
    return {
      id: message.id,
      status: message.status,
      result: message.result,
      createdAt: message.createdAt,
    };
  }
}

async function validateTriageResult(content: string): Promise<TriageResultDto> {
  let parsed: unknown;
  try {
    parsed = JSON.parse(content);
  } catch {
    throw new InvalidTriageResultError('non_json_reply');
  }

  const result = plainToInstance(TriageResultDto, parsed);
  const errors = await validate(result, {
    whitelist: true,
    forbidNonWhitelisted: true,
    validationError: { target: false, value: false },
  });
  if (errors.length > 0) {
    throw new InvalidTriageResultError('invalid_or_invented_category');
  }
  return result;
}

class InvalidTriageResultError extends Error {
  constructor(readonly failurePath: string) {
    super(failurePath);
  }
}