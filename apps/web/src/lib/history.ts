// Free plan history window (docs/domain.md#planos): the last 12 months; undated records always stay.
import { DAY_MS, FREE_HISTORY_DAYS } from '@qr/core';

export function withinPlan<R extends { date: string | null }>(
  records: readonly R[],
  plan: 'free' | 'premium',
  now: number = Date.now(),
): R[] {
  if (plan !== 'free') return [...records];
  const cutoff = now - FREE_HISTORY_DAYS * DAY_MS;
  return records.filter(r => !r.date || new Date(`${r.date}T12:00`).getTime() >= cutoff);
}

export const FREE_HISTORY_NOTICE = 'O plano grátis mostra os últimos 12 meses. O histórico completo está no Premium.';
