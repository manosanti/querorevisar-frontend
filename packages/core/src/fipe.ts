// FIPE card texts (docs/domain.md#fipe-no-card-do-veículo).
import { DAY_MS } from './constants.ts';

export type FipeTrend = 'up' | 'down' | 'flat';

export function fipeTrend(deltaPct: number | null | undefined): FipeTrend {
  if (!deltaPct) return 'flat';
  return deltaPct > 0 ? 'up' : 'down';
}

/** v14: "+1,2% em 30 dias", "−0,8% em 30 dias" (minus sign) or "Estável em 30 dias". deltaPct is a percentage. */
export function fipeDeltaText(deltaPct: number | null | undefined): string {
  const rounded = Math.round((deltaPct ?? 0) * 10) / 10;
  if (!rounded) return 'Estável em 30 dias';
  const abs = Math.abs(rounded).toFixed(1).replace('.', ',');
  return `${rounded > 0 ? '+' : '−'}${abs}% em 30 dias`;
}

/** "atualizada há N dias" (singular for one day, "hoje" on the same day). */
export function fipeUpdatedText(updatedAt: string | number, now: number = Date.now()): string {
  const t = typeof updatedAt === 'number' ? updatedAt : Date.parse(updatedAt);
  const days = Math.max(0, Math.floor((now - t) / DAY_MS));
  if (days === 0) return 'atualizada hoje';
  return days === 1 ? 'atualizada há 1 dia' : `atualizada há ${days} dias`;
}

const BRAND_ALIASES: Record<string, string> = { 'GM - Chevrolet': 'Chevrolet', 'VW - VolksWagen': 'Volkswagen' };
const SPEC_TOKEN =
  /^(\d+[.,]\d+|\d+(cc|cv|v)|\d+p|\d+x\d+|flex|mec\.?|aut\.?|turbo|tsi|tfsi|tb|cvt|diesel|gasolina|alcool|álcool|hybrid|elétrico|eletrico)$/i;

/** All-caps words of 4+ letters become title case ("ONIX" → "Onix"); acronyms like "LTZ" or "HB20" stay. */
function tidyCase(token: string): string {
  return /^[A-ZÀ-Ý]{4,}$/.test(token) ? token.charAt(0) + token.slice(1).toLowerCase() : token;
}

/** Display brand from a FIPE brand name: "GM - Chevrolet" → "Chevrolet", "BAJAJ" → "Bajaj". */
export function fipeDisplayBrand(name: string): string {
  const clean = name.replace(/\s+/g, ' ').trim();
  const aliased = BRAND_ALIASES[clean] ?? (clean.includes(' - ') ? clean.split(' - ').pop()! : clean);
  return aliased
    .split(' ')
    .map(w => w.split('-').map(tidyCase).join('-'))
    .join(' ');
}

/**
 * Display model from a FIPE model/version name: keeps the words before the engine/spec part, at most 3.
 * "ONIX Lollapalooza 1.0 F.Power 5p Mec." → "Onix Lollapalooza", "PULSAR N150 160cc" → "Pulsar N150".
 */
export function fipeDisplayModel(name: string): string {
  const tokens = name.replace(/\s+/g, ' ').trim().split(' ');
  const out: string[] = [];
  for (const t of tokens) {
    if (SPEC_TOKEN.test(t) || out.length === 3) break;
    out.push(tidyCase(t));
  }
  return out.length ? out.join(' ') : name.trim();
}
