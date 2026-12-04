import { startAnalytics } from '@/lib/client/analytics';

// Analytics must never break a page: a failed load only costs the events.
startAnalytics().catch(() => undefined);
