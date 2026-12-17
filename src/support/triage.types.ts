export const TRIAGE_CATEGORIES = [
  'ORDER',
  'DELIVERY',
  'PAYMENT',
  'FOOD_QUALITY',
  'ACCOUNT',
  'OTHER',
] as const;

export type TriageCategory = (typeof TRIAGE_CATEGORIES)[number];

export type SupportMessageStatus = 'PENDING' | 'CLASSIFIED' | 'FALLBACK';