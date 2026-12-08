// Figures of the v14 overview (docs/reference/QueroRevisar v14.dc.html): health gauge, odometer, road of next
// stops, overdue pill, spend of the year by category, month totals and tips. Pure functions over the app model.
import type { MaintenanceRecord } from '@qr/api-client';
import { KEY_ITEMS, type CatalogItem } from '@qr/core';
import type { ItemRow } from './model.ts';

export type HealthKey = 'ok' | 'warn' | 'over' | 'none';
export const HEALTH_KEYS: readonly HealthKey[] = ['ok', 'warn', 'over', 'none'];

export interface HealthCounts {
  ok: number;
  warn: number;
  over: number;
  none: number;
  total: number;
}

const KEY = new Set<string>(KEY_ITEMS);

/**
 * Items the health gauge follows (owner decision 08/12/2026): the main items plus every item that already has a
 * record. The whole catalog (170+ items for a car) would keep the needle near zero.
 */
export function trackedRows(rows: readonly ItemRow[]): ItemRow[] {
  return rows.filter(r => KEY.has(r.item.name) || r.status.key !== 'none');
}

export function healthCounts(rows: readonly ItemRow[]): HealthCounts {
  const c: HealthCounts = { ok: 0, warn: 0, over: 0, none: 0, total: rows.length };
  for (const r of rows) c[r.status.key] += 1;
  return c;
}

/** Half circle of radius 90 (viewBox 220×124, path "M20 112 A90 90 0 0 1 200 112"). */
const GAUGE_LENGTH = Math.PI * 90;

export interface GaugeArc {
  key: HealthKey;
  dash: string;
  offset: string;
}

/** One arc per status, in the order ok → warn → over → none, and the needle angle (−90° = empty). */
export function gauge(c: HealthCounts): { arcs: GaugeArc[]; needleDeg: number } {
  let acc = 0;
  const arcs = HEALTH_KEYS.map(key => {
    const len = c.total ? (GAUGE_LENGTH * c[key]) / c.total : 0;
    const arc = {
      key,
      dash: `${Math.max(0, len - 3).toFixed(1)} ${GAUGE_LENGTH.toFixed(1)}`,
      offset: (-acc).toFixed(1),
    };
    acc += len;
    return arc;
  });
  return { arcs, needleDeg: c.total ? (c.ok / c.total) * 180 - 90 : -90 };
}

export function odometerDigits(km: number): string[] {
  return String(Math.round(km)).padStart(6, '0').split('');
}

export interface RoadStop {
  km: number;
  itemIds: string[];
  label: string;
  /** Any item of the stop is in attention (yellow dot). */
  warn: boolean;
  /** Dot position on the road, 0–100. */
  leftPct: number;
  /** Label row: above (true) or below the road. */
  top: boolean;
  /** Left edge of the label box (its width is the labelPct given to roadStops), 0–(100 − labelPct). */
  labelLeftPct: number;
  /** Text alignment inside the box: against the card edges, or after a nudge away from a neighbour. */
  labelAlign: 'start' | 'center' | 'end';
}

const lowerFirst = (s: string) => s.charAt(0).toLowerCase() + s.slice(1);

function joinNames(names: string[]): string {
  const parts = names.map((n, i) => (i ? lowerFirst(n) : n));
  return parts.length > 1 ? `${parts.slice(0, -1).join(', ')} e ${parts[parts.length - 1]}` : (parts[0] ?? '');
}

/**
 * Next stops by km (items in dia or atenção due ahead), grouped by km, at most `max`. Labels are boxes `labelPct`
 * wide: they alternate above and below the road like the v14, switch rows or slide right when they would cover a
 * neighbour, and never leave the card.
 */
export function roadStops(
  rows: readonly ItemRow[],
  estKm: number,
  max = 5,
  labelPct = 15,
): { stops: RoadStop[]; carPct: number } {
  const groups: Array<{ km: number; rows: ItemRow[] }> = [];
  const ahead = rows
    .filter(
      r => (r.status.key === 'ok' || r.status.key === 'warn') && r.status.dueKm !== null && r.status.dueKm > estKm,
    )
    .sort((a, b) => a.status.dueKm! - b.status.dueKm!);
  for (const r of ahead) {
    const g = groups.find(x => x.km === r.status.dueKm);
    if (g) g.rows.push(r);
    else groups.push({ km: r.status.dueKm!, rows: [r] });
  }
  const shown = groups.slice(0, max);
  const r0 = estKm - 1500;
  const r1 = (shown.length ? shown[shown.length - 1]!.km : estKm + 10000) + 1000;
  const pos = (km: number) => ((km - r0) / (r1 - r0)) * 100;
  const W = labelPct;
  const lastRight = { top: -Infinity, bottom: -Infinity };
  let prevTop = false;
  const stops = shown.map((g, i): RoadStop => {
    const leftPct = pos(g.km);
    const desired = Math.min(Math.max(leftPct - W / 2, 0), 100 - W);
    const prefer = i === 0 ? true : !prevTop;
    const fits = (top: boolean) => desired >= lastRight[top ? 'top' : 'bottom'];
    const top = fits(prefer)
      ? prefer
      : fits(!prefer)
        ? !prefer
        : lastRight[prefer ? 'top' : 'bottom'] <= lastRight[prefer ? 'bottom' : 'top']
          ? prefer
          : !prefer;
    const lane = top ? 'top' : 'bottom';
    const labelLeftPct = Math.min(Math.max(desired, lastRight[lane]), 100 - W);
    lastRight[lane] = labelLeftPct + W;
    prevTop = top;
    const labelAlign =
      labelLeftPct !== desired || leftPct - W / 2 < 0 ? 'start' : leftPct + W / 2 > 100 ? 'end' : 'center';
    return {
      km: g.km,
      itemIds: g.rows.map(r => r.item.id),
      label: joinNames(g.rows.map(r => r.item.name)),
      warn: g.rows.some(r => r.status.key === 'warn'),
      leftPct,
      top,
      labelLeftPct,
      labelAlign,
    };
  });
  return { carPct: pos(estKm), stops };
}

/** Pill next to "Próximas paradas na estrada": "{nome} vencido" or "{n} itens vencidos". */
export function overTimeLabel(rows: readonly ItemRow[]): string | null {
  const over = rows.filter(r => r.status.key === 'over');
  if (!over.length) return null;
  return over.length === 1 ? `${over[0]!.item.name} vencido` : `${over.length} itens vencidos`;
}

const yearOf = (date: string) => Number(date.slice(0, 4));
const monthOf = (date: string) => Number(date.slice(5, 7)) - 1;

/**
 * Date a record counts in for spend: its own date, or, for an undated change with a cost ("Não lembro"), the day it
 * was registered. Undated records without a cost (answers of "Completar o carro") count nowhere.
 */
export function spendDate(r: Pick<MaintenanceRecord, 'date' | 'costCents' | 'createdAt'>): string | null {
  return r.date ?? (r.costCents ? r.createdAt.slice(0, 10) : null);
}

export interface YearSpend {
  totalCents: number;
  count: number;
  cats: Array<{ name: string; cents: number; pct: number }>;
}

/** "Gasto em {ano}": records of the year (see spendDate), by catalog category, biggest first (at most 4). */
export function yearSpend(
  records: readonly MaintenanceRecord[],
  items: readonly CatalogItem[],
  year: number,
): YearSpend {
  const category = new Map(items.map(i => [i.id, i.categoryName]));
  const inYear = records.filter(r => {
    const d = spendDate(r);
    return !!d && yearOf(d) === year;
  });
  const byCat = new Map<string, number>();
  for (const r of inYear) {
    const name = category.get(r.itemId);
    if (name && r.costCents) byCat.set(name, (byCat.get(name) ?? 0) + r.costCents);
  }
  const sorted = [...byCat].sort((a, b) => b[1] - a[1]).slice(0, 4);
  const top = sorted[0]?.[1] ?? 1;
  return {
    totalCents: inYear.reduce((s, r) => s + (r.costCents ?? 0), 0),
    count: inYear.length,
    cats: sorted.map(([name, cents]) => ({ name, cents, pct: Math.round((cents / top) * 100) })),
  };
}

/** Spend of each month (0 = janeiro) of the year (see spendDate). */
export function monthTotals(records: readonly MaintenanceRecord[], year: number): number[] {
  const out = Array.from({ length: 12 }, () => 0);
  for (const r of records) {
    const d = spendDate(r);
    if (d && yearOf(d) === year) out[monthOf(d)]! += r.costCents ?? 0;
  }
  return out;
}

/** "Dica do QueroRevisar": the item overdue by time (when there is one) and the weekly km reminder. */
export function tips(rows: readonly ItemRow[]): string[] {
  const out: string[] = [];
  const byTime = rows.find(r => r.status.key === 'over' && r.status.byTime && r.item.months);
  if (byTime) {
    out.push(`${byTime.item.name} vence por tempo, não por km. O seu passou do limite de ${byTime.item.months} meses.`);
  }
  out.push('Confirmar a km toda segunda mantém os prazos certos sem você precisar lembrar.');
  return out;
}
