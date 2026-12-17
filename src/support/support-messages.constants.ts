export const SUPPORT_MESSAGE_REPOSITORY = Symbol('SUPPORT_MESSAGE_REPOSITORY');
export const TRIAGE_SYSTEM_PROMPT = Symbol('TRIAGE_SYSTEM_PROMPT');

export const TRIAGE_FALLBACK = {
  category: 'OTHER',
  confidence: 0,
} as const;