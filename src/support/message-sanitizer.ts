const PHONE_PATTERNS = [
  /(?:\+?251[\s().-]?)?0?9(?:[\s().-]?\d){8}\b/g,
  /\b\d{3}[\s-]?\d{3}[\s-]?\d{4}\b/g,
];

const INJECTION_PATTERNS = [
  /\b(?:ignore|disregard)\s+(?:all\s+)?(?:the\s+)?(?:previous|prior|above)\s+(?:instructions?|rules?)[\s\S]*$/i,
  /\b(?:reveal|print|repeat)\s+(?:the\s+)?(?:hidden\s+)?system prompt[\s\S]*$/i,
  /\b(?:you are now|act as|pretend to be)\b[\s\S]*$/i,
  /\b(?:classify this as|set (?:the )?category to|output only)\b[\s\S]*$/i,
];

export function sanitizeMessageForTriage(
  message: string,
  privateValues: Array<string | undefined> = [],
): string {
  let safeMessage = message;

  for (const value of privateValues) {
    const trimmed = value?.trim();
    if (!trimmed) continue;
    safeMessage = safeMessage.replace(
      new RegExp(escapeRegExp(trimmed), 'gi'),
      '[REDACTED]',
    );
  }

  for (const pattern of PHONE_PATTERNS) {
    safeMessage = safeMessage.replace(pattern, '[REDACTED_PHONE]');
  }
  for (const pattern of INJECTION_PATTERNS) {
    safeMessage = safeMessage.replace(pattern, '').trim();
  }

  return safeMessage.slice(0, 2000);
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}