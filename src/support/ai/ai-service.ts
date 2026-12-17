export const AI_SERVICE = Symbol('AI_SERVICE');

export type AiReply = {
  content: string;
  promptTokens: number;
  completionTokens: number;
};

export interface AiService {
  classify(message: string, systemPrompt: string): Promise<AiReply>;
}