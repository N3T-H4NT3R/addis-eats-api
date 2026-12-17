import { randomUUID } from 'node:crypto';
import type { TriageResultDto } from './dto/triage-result.dto';
import type { SupportMessageStatus } from './triage.types';

export type StoredSupportMessage = {
  id: string;
  message: string;
  status: SupportMessageStatus;
  result: TriageResultDto | null;
  createdAt: string;
};

export interface SupportMessageRepository {
  create(message: Omit<StoredSupportMessage, 'id'>): StoredSupportMessage;
  byId(id: string): StoredSupportMessage | undefined;
  complete(
    id: string,
    status: Exclude<SupportMessageStatus, 'PENDING'>,
    result: TriageResultDto,
  ): StoredSupportMessage | undefined;
}

export class InMemorySupportMessageRepository implements SupportMessageRepository {
  private readonly messages = new Map<string, StoredSupportMessage>();

  create(message: Omit<StoredSupportMessage, 'id'>): StoredSupportMessage {
    const created = { ...message, id: randomUUID() };
    this.messages.set(created.id, created);
    return created;
  }

  byId(id: string): StoredSupportMessage | undefined {
    return this.messages.get(id);
  }

  complete(
    id: string,
    status: Exclude<SupportMessageStatus, 'PENDING'>,
    result: TriageResultDto,
  ): StoredSupportMessage | undefined {
    const message = this.messages.get(id);
    if (!message) return undefined;
    message.status = status;
    message.result = result;
    return message;
  }
}