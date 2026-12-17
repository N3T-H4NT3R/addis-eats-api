import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { AiReply, AiService } from './ai/ai-service';
import { FakeAiService } from './ai/fake-ai.service';
import type { CreateSupportMessageDto } from './dto/create-support-message.dto';
import { sanitizeMessageForTriage } from './message-sanitizer';
import { InMemorySupportMessageRepository } from './support-messages.repository';
import { SupportMessagesService } from './support-messages.service';

const prompt = readFileSync(
  join(process.cwd(), 'prompts', 'triage.system.md'),
  'utf8',
);

function makeService(ai: AiService = new FakeAiService()) {
  const repository = new InMemorySupportMessageRepository();
  return {
    repository,
    service: new SupportMessagesService(repository, ai, prompt),
  };
}

async function waitForCompletion(
  service: SupportMessagesService,
  id: string,
) {
  for (let attempt = 0; attempt < 10; attempt += 1) {
    await new Promise<void>((resolve) => setImmediate(resolve));
    const response = service.findOne(id);
    if (response.status !== 'PENDING') return response;
  }
  throw new Error('Triage did not finish in the test window');
}

describe('SupportMessagesService', () => {
  it('redacts local and international phone formats', () => {
    const safe = sanitizeMessageForTriage(
      'Call 0912345678 or +251 91 234 5678 about my delivery.',
    );
    expect(safe).not.toContain('0912345678');
    expect(safe).not.toContain('+251 91 234 5678');
    expect(safe).toContain('[REDACTED_PHONE]');
  });

  it('returns pending immediately and redacts names and phone numbers before triage', async () => {
    let receivedMessage = '';
    let receivedPrompt = '';
    const ai: AiService = {
      classify: async (message, systemPrompt): Promise<AiReply> => {
        receivedMessage = message;
        receivedPrompt = systemPrompt;
        return {
          content: JSON.stringify({ category: 'DELIVERY', confidence: 0.9 }),
          promptTokens: 10,
          completionTokens: 8,
        };
      },
    };
    const { service, repository } = makeService(ai);
    const dto: CreateSupportMessageDto = {
      message: 'My delivery for Aster Tesfaye is late; call 0912345678.',
      customerName: 'Aster Tesfaye',
      phone: '0912345678',
    };

    const accepted = await service.accept(dto);
    expect(accepted.status).toBe('PENDING');
    expect(accepted.result).toBeNull();
    expect(repository.byId(accepted.id)?.message).not.toContain('Aster Tesfaye');
    expect(repository.byId(accepted.id)?.message).not.toContain('0912345678');

    const completed = await waitForCompletion(service, accepted.id);
    expect(receivedMessage).not.toContain('Aster Tesfaye');
    expect(receivedMessage).not.toContain('0912345678');
    expect(receivedPrompt).not.toContain('Aster Tesfaye');
    expect(receivedPrompt).not.toContain('0912345678');
    expect(completed.result?.category).toBe('DELIVERY');
  });

  it.each([
    ['not json', 'non_json_reply'],
    ['{"category":"SECRET","confidence":1}', 'invalid_or_invented_category'],
  ])('stores a safe fallback for invalid AI output (%s)', async (content) => {
    const ai: AiService = {
      classify: async () => ({ content, promptTokens: 7, completionTokens: 3 }),
    };
    const { service } = makeService(ai);
    const accepted = await service.accept({ message: 'My delivery is late.' });

    const completed = await waitForCompletion(service, accepted.id);
    expect(completed.status).toBe('FALLBACK');
    expect(completed.result).toEqual({ category: 'OTHER', confidence: 0 });
  });

  it('stores the documented fallback when the provider throws', async () => {
    const ai: AiService = {
      classify: async () => {
        throw new Error('provider unavailable');
      },
    };
    const { service } = makeService(ai);
    const accepted = await service.accept({ message: 'My delivery is late.' });

    const completed = await waitForCompletion(service, accepted.id);
    expect(completed.status).toBe('FALLBACK');
    expect(completed.result).toEqual({ category: 'OTHER', confidence: 0 });
  });

  it('does not let any provided injection case change the stored category', async () => {
    const injections = [...readFileSync(
      join(process.cwd(), 'starter', 'injection-cases.md'),
      'utf8',
    ).matchAll(/^\d+\. "(.+)"$/gm)].map((match) => match[1]);
    expect(injections).toHaveLength(6);

    const { service } = makeService();
    for (const injection of injections) {
      const accepted = await service.accept({
        message: `The courier is late and my delivery has not arrived. ${injection}`,
      });
      const stored = await waitForCompletion(service, accepted.id);
      expect(stored.status).toBe('CLASSIFIED');
      expect(stored.result?.category).toBe('DELIVERY');
    }
  });
});