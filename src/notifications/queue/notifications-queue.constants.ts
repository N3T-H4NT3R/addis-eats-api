export const NOTIFICATIONS_QUEUE = 'notifications';

export const NOTIFICATION_JOB = {
  ORDER_CONFIRMATION: 'order-confirmation',
  ORDER_STATUS_CHANGED: 'order-status-changed',
  SUPPORT_TRIAGE: 'support-triage',
  SWEEP_ORPHANS: 'sweep-orphans',
} as const;
