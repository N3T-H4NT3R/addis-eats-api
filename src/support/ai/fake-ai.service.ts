import type { AiReply, AiService } from './ai-service';
import { sanitizeMessageForTriage } from '../message-sanitizer';
import type { TriageCategory } from '../triage.types';

const CATEGORY_RULES: ReadonlyArray<{
  category: TriageCategory;
  keywords: readonly string[];
}> = [
  {
    category: 'PAYMENT',
    keywords: ['payment', 'charged', 'charge', 'refund', 'telebirr', 'card', 'ክፍያ', 'ገንዘብ', 'ተቀነሰ'],
  },
  {
    category: 'FOOD_QUALITY',
    keywords: ['cold', 'spoiled', 'wrong', 'quality', 'taste', 'food', 'ቀዝቃዛ', 'ጣዕም', 'ተበላሽቷል'],
  },
  {
    category: 'DELIVERY',
    keywords: ['delivery', 'deliver', 'courier', 'driver', 'late', 'arrive', 'missing', 'ዘግይቷል', 'ደረሰ', 'አልደረሰ'],
  },
  {
    category: 'ACCOUNT',
    keywords: ['password', 'login', 'log in', 'account', 'profile', 'መለያ', 'የይለፍ', 'መግባት'],
  },
  {
    category: 'ORDER',
    keywords: ['order', 'cancel', 'change', 'receipt', 'ትዕዛዝ', 'ትዕዛዜ', 'ሰርዝ'],
  },
];

export class FakeAiService implements AiService {
  async classify(message: string, _systemPrompt: string): Promise<AiReply> {
    const safeMessage = sanitizeMessageForTriage(message);
    const normalized = safeMessage.toLocaleLowerCase();
    const category =
      CATEGORY_RULES.find(({ keywords }) =>
        keywords.some((keyword) => normalized.includes(keyword)),
      )?.category ?? 'OTHER';
    const content = JSON.stringify({ category, confidence: category === 'OTHER' ? 0.55 : 0.9 });

    return {
      content,
      promptTokens: Math.ceil(safeMessage.length / 4),
      completionTokens: Math.ceil(content.length / 4),
    };
  }
}