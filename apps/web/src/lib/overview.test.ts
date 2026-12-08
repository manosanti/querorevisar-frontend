// Figures of the v14 overview (docs/reference/QueroRevisar v14.dc.html, renderVals → V14).
import type { MaintenanceRecord } from '@qr/api-client';
import type { CatalogItem, DueStatus } from '@qr/core';
import { describe, expect, it } from 'vitest';
import type { ItemRow } from './model.ts';
import {
  gauge,
  healthCounts,
  monthTotals,
  odometerDigits,
  overTimeLabel,
  roadStops,
  tips,
  trackedRows,
  yearSpend,
} from './overview.ts';

type Key = DueStatus['key'];

function row(
  id: string,
  name: string,
  key: Key,
  extra: Partial<DueStatus> = {},
  item: Partial<CatalogItem> = {},
): ItemRow {
  return {
    item: { id, name, km: 10000, months: 12, categoryName: 'Motor', ...item } as CatalogItem,
    status: {
      key,
      record: null,
      pct: 0,
      kmLeft: null,
      monthsLeft: null,
      monthsUsed: null,
      byTime: false,
      dueKm: null,
      ...extra,
    },
    line: '',
    badge: '',
    barPct: 0,
  };
}

const many = (n: number, key: Key) => Array.from({ length: n }, (_, i) => row(`${key}${i}`, `${key} ${i}`, key));
// v14 sample: 6 em dia, 2 atenção, 1 vencido, 2 sem registro.
const v14Rows = [...many(6, 'ok'), ...many(2, 'warn'), ...many(1, 'over'), ...many(2, 'none')];

describe('healthCounts and gauge', () => {
  it('counts the v14 sample and draws its arcs and needle', () => {
    const c = healthCounts(v14Rows);
    expect(c).toEqual({ ok: 6, warn: 2, over: 1, none: 2, total: 11 });
    const g = gauge(c);
    expect(g.needleDeg).toBeCloseTo(8.18, 2);
    expect(g.arcs).toEqual([
      { key: 'ok', dash: '151.2 282.7', offset: '0.0' },
      { key: 'warn', dash: '48.4 282.7', offset: '-154.2' },
      { key: 'over', dash: '22.7 282.7', offset: '-205.6' },
      { key: 'none', dash: '48.4 282.7', offset: '-231.3' },
    ]);
  });

  it('the gauge follows the main items and the ones with a record, not the whole catalog', () => {
    const rows = [
      row('m1', 'Óleo do motor', 'none'),
      row('m2', 'Filtro de óleo', 'ok'),
      row('x1', 'Bujão do cárter e arruela', 'none'),
      row('x2', 'Retentor de válvulas', 'warn'),
    ];
    expect(trackedRows(rows).map(r => r.item.id)).toEqual(['m1', 'm2', 'x2']);
    expect(healthCounts(trackedRows(rows))).toEqual({ ok: 1, warn: 1, over: 0, none: 1, total: 3 });
  });

  it('has no NaN when the vehicle has no items yet', () => {
    const g = gauge(healthCounts([]));
    expect(g.needleDeg).toBe(-90);
    for (const a of g.arcs) expect(a.dash).toBe('0.0 282.7');
  });
});

describe('odometerDigits', () => {
  it('pads to six digits', () => {
    expect(odometerDigits(48320)).toEqual(['0', '4', '8', '3', '2', '0']);
    expect(odometerDigits(1234567.4)).toEqual(['1', '2', '3', '4', '5', '6', '7']);
  });
});

describe('roadStops', () => {
  it('groups items due at the same km and marks attention stops', () => {
    const rows = [
      row('oleo', 'Óleo do motor', 'warn', { dueKm: 49500 }),
      row('foleo', 'Filtro de óleo', 'warn', { dueKm: 49500 }),
      row('rodizio', 'Rodízio dos pneus', 'ok', { dueKm: 53200 }),
      row('fluido', 'Fluido de freio', 'over', { dueKm: null, byTime: true }),
      row('velas', 'Velas de ignição', 'none'),
    ];
    const r = roadStops(rows, 48320);
    expect(r.stops.map(s => s.label)).toEqual(['Óleo do motor e filtro de óleo', 'Rodízio dos pneus']);
    expect(r.stops[0]).toMatchObject({ km: 49500, itemIds: ['oleo', 'foleo'], warn: true, top: true });
    expect(r.stops[1]).toMatchObject({ km: 53200, warn: false, top: false, labelAlign: 'center' });
    // R0 = 48320 − 1500, R1 = 53200 + 1000
    expect(r.carPct).toBeCloseTo((1500 / (54200 - 46820)) * 100, 5);
  });

  it('keeps only the car when nothing is due ahead by km', () => {
    const r = roadStops([row('fluido', 'Fluido de freio', 'over', { byTime: true }), row('v', 'Velas', 'none')], 48320);
    expect(r.stops).toEqual([]);
    expect(r.carPct).toBeCloseTo((1500 / 12500) * 100, 5); // R1 = km + 10000 + 1000
  });

  it('keeps labels inside the card: start-aligned near the left edge, end-aligned near the right', () => {
    const rows = [
      row('a', 'Óleo do motor', 'warn', { dueKm: 48100 }),
      row('b', 'Correia dentada', 'ok', { dueKm: 70000 }),
    ];
    const r = roadStops(rows, 48000, 5, 15);
    expect(r.stops[0]).toMatchObject({ labelAlign: 'start', labelLeftPct: 0 });
    expect(r.stops[1]).toMatchObject({ labelAlign: 'end', labelLeftPct: 85 });
  });

  it('never lets two labels of the same row overlap (the demo car of the owner screenshots)', () => {
    const rows = [
      row('oleo', 'Óleo do motor', 'warn', { dueKm: 49500 }),
      row('foleo', 'Filtro de óleo', 'warn', { dueKm: 49500 }),
      row('rod', 'Rodízio de pneus', 'ok', { dueKm: 53200 }),
      row('far', 'Filtro de ar', 'ok', { dueKm: 54500 }),
      row('cab', 'Filtro de cabine', 'ok', { dueKm: 54500 }),
      row('velas', 'Velas de ignição', 'ok', { dueKm: 58000 }),
      row('bat', 'Bateria', 'ok', { dueKm: 78000 }),
    ];
    const { stops } = roadStops(rows, 48320, 5, 15);
    for (const top of [true, false]) {
      const lane = stops.filter(s => s.top === top).sort((a, b) => a.labelLeftPct - b.labelLeftPct);
      for (let i = 1; i < lane.length; i++) {
        expect(lane[i]!.labelLeftPct).toBeGreaterThanOrEqual(lane[i - 1]!.labelLeftPct + 15);
      }
      for (const s of lane) expect(s.labelLeftPct).toBeGreaterThanOrEqual(0);
      for (const s of lane) expect(s.labelLeftPct).toBeLessThanOrEqual(85);
    }
  });

  it('shows at most five stops', () => {
    const rows = Array.from({ length: 8 }, (_, i) => row(`i${i}`, `Item ${i}`, 'ok', { dueKm: 50000 + i * 1000 }));
    expect(roadStops(rows, 48000).stops).toHaveLength(5);
  });
});

describe('overTimeLabel', () => {
  it('names one overdue item or counts several', () => {
    expect(overTimeLabel([row('a', 'Fluido de freio', 'over'), row('b', 'Óleo', 'ok')])).toBe(
      'Fluido de freio vencido',
    );
    expect(overTimeLabel([row('a', 'A', 'over'), row('b', 'B', 'over')])).toBe('2 itens vencidos');
    expect(overTimeLabel([row('b', 'B', 'warn')])).toBeNull();
  });
});

const V = 'v1';
function rec(
  itemId: string,
  date: string | null,
  costCents: number | null,
  createdAt = '2026-01-01T12:00:00Z',
): MaintenanceRecord {
  return {
    id: `${itemId}-${date}`,
    vehicleId: V,
    itemId,
    km: 1,
    date,
    costCents,
    brand: null,
    where: 'shop',
    createdAt,
    updatedAt: createdAt,
  };
}

describe('yearSpend and monthTotals', () => {
  const items = [
    { id: 'oleo', categoryName: 'Motor' },
    { id: 'foleo', categoryName: 'Motor' },
    { id: 'far', categoryName: 'Motor' },
    { id: 'cabine', categoryName: 'Conforto' },
    { id: 'rodizio', categoryName: 'Pneus' },
    { id: 'alinh', categoryName: 'Pneus' },
    { id: 'pastilha', categoryName: 'Freios' },
  ] as CatalogItem[];
  // v14 SEED in 2026: four on 1 jun, two on 16 out, two on 6 jan; a 2025 record and an undated one registered
  // in 2025 stay out.
  const records = [
    rec('oleo', '2026-06-01', 28900),
    rec('foleo', '2026-06-01', 6000),
    rec('far', '2026-06-01', 12000),
    rec('cabine', '2026-06-01', 9000),
    rec('rodizio', '2026-10-16', 4000),
    rec('alinh', '2026-10-16', 12000),
    rec('oleo', '2026-01-06', 23000),
    rec('foleo', '2026-01-06', 5000),
    rec('pastilha', '2025-08-01', 34000),
    rec('pastilha', null, 9900, '2025-12-20T12:00:00Z'),
  ];

  it('sums the year by category, biggest first', () => {
    expect(yearSpend(records, items, 2026)).toEqual({
      totalCents: 99900,
      count: 8,
      cats: [
        { name: 'Motor', cents: 74900, pct: 100 },
        { name: 'Pneus', cents: 16000, pct: 21 },
        { name: 'Conforto', cents: 9000, pct: 12 },
      ],
    });
  });

  it('counts an undated change with a cost in the month it was registered', () => {
    // "Não lembro" leaves the date empty: the spend still belongs to when the user registered it.
    const undated = [
      ...records,
      rec('pastilha', null, 10000, '2026-03-10T12:00:00Z'),
      rec('far', null, null, '2026-03-10T12:00:00Z'),
    ];
    expect(yearSpend(undated, items, 2026)).toMatchObject({ totalCents: 109900, count: 9 });
    expect(monthTotals(undated, 2026)[2]).toBe(10000);
  });

  it('totals each month of the year', () => {
    const m = monthTotals(records, 2026);
    expect(m).toHaveLength(12);
    expect(m[0]).toBe(28000);
    expect(m[5]).toBe(55900);
    expect(m[9]).toBe(16000);
    expect(m[7]).toBe(0);
  });
});

describe('tips', () => {
  it('explains the item overdue by time and always reminds to confirm the km', () => {
    const t = tips([row('fluido', 'Fluido de freio', 'over', { byTime: true }, { months: 24, km: null })]);
    expect(t).toEqual([
      'Fluido de freio vence por tempo, não por km. O seu passou do limite de 24 meses.',
      'Confirmar a km toda segunda mantém os prazos certos sem você precisar lembrar.',
    ]);
    expect(tips([])).toEqual(['Confirmar a km toda segunda mantém os prazos certos sem você precisar lembrar.']);
  });
});
