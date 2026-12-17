import { Module } from '@nestjs/common';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { AI_SERVICE } from './ai/ai-service';
import { FakeAiService } from './ai/fake-ai.service';
import { ProviderAiService } from './ai/provider-ai.service';
import { SupportMessagesController } from './support-messages.controller';
import {
  SUPPORT_MESSAGE_REPOSITORY,
  TRIAGE_SYSTEM_PROMPT,
} from './support-messages.constants';
import { InMemorySupportMessageRepository } from './support-messages.repository';
import { SupportMessagesService } from './support-messages.service';
import { NotificationsQueueModule } from '../notifications/queue/notifications-queue.module';
import { appConfig } from '../config/app.config';

@Module({
  imports: [NotificationsQueueModule],
  controllers: [SupportMessagesController],
  providers: [
    SupportMessagesService,
    {
      provide: SUPPORT_MESSAGE_REPOSITORY,
      useFactory: () => new InMemorySupportMessageRepository(),
    },
    {
      provide: TRIAGE_SYSTEM_PROMPT,
      useFactory: () =>
        readFileSync(join(process.cwd(), 'prompts', 'triage.system.md'), 'utf8'),
    },
    {
      provide: AI_SERVICE,
      useFactory: () => {
        const apiKey = appConfig.aiApiKey;
        if (!apiKey) return new FakeAiService();
        return new ProviderAiService(
          apiKey,
          appConfig.aiModel,
          appConfig.aiApiUrl,
        );
      },
    },
  ],
  exports: [SupportMessagesService],
})
export class SupportMessagesModule {}