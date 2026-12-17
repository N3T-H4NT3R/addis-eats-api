import type { AiReply, AiService } from './ai-service';

const REQUEST_TIMEOUT_MS = 8_000;
const MAX_TOKENS = 120;

type ProviderResponse = {
  choices?: Array<{ message?: { content?: unknown } }>;
  usage?: { prompt_tokens?: unknown; completion_tokens?: unknown };
};

export class ProviderAiService implements AiService {
  constructor(
    private readonly apiKey: string,
    private readonly model: string,
    private readonly endpoint: string,
  ) {}

  async classify(message: string, systemPrompt: string): Promise<AiReply> {
    const response = await fetch(this.endpoint, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${this.apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: this.model,
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: message },
        ],
        max_tokens: MAX_TOKENS,
        temperature: 0,
      }),
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });

    if (!response.ok) {
      throw new Error(`AI provider returned HTTP ${response.status}`);
    }

    const payload = (await response.json()) as ProviderResponse;
    const content = payload.choices?.[0]?.message?.content;
    if (typeof content !== 'string') {
      throw new Error('AI provider returned no text content');
    }

    return {
      content,
      promptTokens: this.tokenCount(payload.usage?.prompt_tokens),
      completionTokens: this.tokenCount(payload.usage?.completion_tokens),
    };
  }

  private tokenCount(value: unknown): number {
    return typeof value === 'number' && Number.isFinite(value) && value >= 0
      ? value
      : 0;
  }
}