// Copy and demo data of the home page, taken verbatim from docs/reference/QueroRevisar Landing.dc.html.
import { fmtInt, moneyShort } from '@qr/core';
import catalog from '../../../../data/catalog.json';

/** Items in the maintenance catalog, read from data/catalog.json so the landing follows the app (decided 01/12/2026). */
export const CATALOG_TOTAL = catalog.total;

export const FREE_FEATURES = [
  '1 veículo',
  'Todos os alertas por km e por tempo',
  `Catálogo completo de ${fmtInt(CATALOG_TOTAL)} itens`,
  'Histórico com busca e filtros',
  'Registro em casa ou na oficina',
] as const;

export const PREMIUM_FEATURES = [
  'Tudo do plano grátis',
  'Vários veículos, carro e moto',
  'Sem anúncios',
  'Histórico completo e gastos por veículo',
] as const;

export const FAQ: ReadonlyArray<readonly [question: string, answer: string]> = [
  [
    'Preciso saber a data de cada troca?',
    'Não. Para registrar basta o item e o km do painel no dia da troca. Data, local e valor são opcionais.',
  ],
  [
    'De onde vêm os intervalos de cada item?',
    'De médias pesquisadas por item e por tipo de veículo. Quando o plano de manutenção do fabricante está cadastrado para o seu modelo, ele tem prioridade.',
  ],
  [
    'Como o app sabe a km do meu veículo?',
    'Você atualiza a km do painel quando quiser. Entre uma atualização e outra, o app estima a km pela média que você roda por mês.',
  ],
  [
    'Serve para quem leva na oficina?',
    'Sim. Marque se a troca foi em casa ou na oficina e, se quiser, informe o valor. O histórico separa os dois.',
  ],
  [
    'O plano grátis limita os alertas?',
    'Não. Todos os alertas por km e por tempo aparecem no plano grátis. O Premium libera mais de um veículo e remove anúncios.',
  ],
  [
    'Funciona para moto?',
    'Sim. O catálogo se ajusta ao tipo de veículo, com itens próprios de moto como kit relação e lubrificação da corrente.',
  ],
];

export type VehicleKind = 'car' | 'moto';

export interface ShowcaseVehicle {
  kind: VehicleKind;
  tab: string;
  name: string;
  sub: string;
  items: ReadonlyArray<{ name: string; cat: string; every: string }>;
}

const items = (rows: ReadonlyArray<readonly [string, string, string]>) =>
  rows.map(([name, cat, every]) => ({ name, cat, every }));

export const VEHICLES: readonly ShowcaseVehicle[] = [
  {
    kind: 'car',
    tab: 'Carro',
    name: 'Corolla XEi',
    sub: 'Toyota · 2019 · 48.320 km',
    items: items([
      ['Óleo do motor', 'Motor', '10.000 km · 12 meses'],
      ['Correia dentada', 'Motor', '60.000 km · 48 meses'],
      ['Velas de ignição', 'Ignição', '20.000 km · 24 meses'],
      ['Rodízio de pneus', 'Pneus', '10.000 km · 12 meses'],
      ['Fluido de freio', 'Freios', '20.000 km · 24 meses'],
    ]),
  },
  {
    kind: 'moto',
    tab: 'Moto',
    name: 'CB 500F',
    sub: 'Honda · 2021 · 21.480 km',
    items: items([
      ['Óleo do motor', 'Motor', '10.000 km · 12 meses'],
      ['Kit relação', 'Transmissão', '25.000 km · 36 meses'],
      ['Lubrificação da corrente', 'Transmissão', '500 km · 1 mês'],
      ['Corrente: limpeza e ajuste', 'Transmissão', '5.000 km · 6 meses'],
      ['Fluido de freio', 'Freios', '20.000 km · 24 meses'],
    ]),
  },
];

/** 24×24 stroke icons used by the demo history rows. */
export const ICON_PATHS = {
  drop: 'M12 22a7 7 0 0 0 7-7c0-2-1-3.9-3-5.5s-3.5-4-4-6.5c-.5 2.5-2 4.9-4 6.5C6 11.1 5 13 5 15a7 7 0 0 0 7 7z',
  disc: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6z',
  zap: 'M13 2 3 14h9l-1 8 10-12h-9l1-8z',
  belt: 'M6 12a4 4 0 1 0 0 .01M18 12a4 4 0 1 0 0 .01M6 8h12M6 16h12',
} as const;

export type Place = 'casa' | 'mec';
export type PlaceFilter = 'todos' | Place;

export interface HistoryEntry {
  name: string;
  km: number;
  place: Place;
  costCents: number;
  icon: keyof typeof ICON_PATHS;
  date: string;
}

export const HISTORY: readonly HistoryEntry[] = [
  { name: 'Óleo do motor + filtro', km: 48000, place: 'mec', costCents: 38900, icon: 'drop', date: 'ago 2026' },
  { name: 'Pastilhas de freio dianteiras', km: 45200, place: 'casa', costCents: 16200, icon: 'disc', date: 'mai 2026' },
  { name: 'Velas de ignição', km: 40000, place: 'casa', costCents: 9600, icon: 'zap', date: 'jan 2026' },
  { name: 'Correia dentada', km: 38500, place: 'mec', costCents: 82000, icon: 'belt', date: 'nov 2025' },
  { name: 'Fluido de freio', km: 30100, place: 'mec', costCents: 14000, icon: 'drop', date: 'mar 2025' },
];

export const PLACE_CHIPS: ReadonlyArray<{ key: PlaceFilter; label: string }> = [
  { key: 'todos', label: 'Todos' },
  { key: 'casa', label: 'Em casa' },
  { key: 'mec', label: 'Oficina' },
];

export function historySub(h: HistoryEntry): string {
  return `${fmtInt(h.km)} km · ${h.place === 'casa' ? 'Em casa' : 'Oficina'} · ${h.date}`;
}

export function historyCost(h: HistoryEntry): string {
  return moneyShort(h.costCents);
}

export interface HistoryTotals {
  label: string;
  total: string;
}

/** Footer of the demo history card for a place filter ("5 trocas" / "R$ 1.607"). */
export function historyTotals(place: PlaceFilter): HistoryTotals {
  const rows = HISTORY.filter(h => place === 'todos' || h.place === place);
  const total = rows.reduce((sum, h) => sum + h.costCents, 0);
  const suffix = place === 'casa' ? ' em casa' : place === 'mec' ? ' na oficina' : '';
  return {
    label: `${rows.length}${rows.length === 1 ? ' troca' : ' trocas'}${suffix}`,
    total: moneyShort(total),
  };
}

export type StatusTone = 'ok' | 'warn' | 'over';

/** Hero phone (v14 overview on a phone): odometer digits and the "Saúde do carro" arcs, 9 of 14 items in good standing. */
export const PHONE_ODOMETER = '048320';
export const PHONE_GAUGE: ReadonlyArray<{ key: 'ok' | 'warn' | 'over' | 'none'; pct: number }> = [
  { key: 'ok', pct: 64 },
  { key: 'warn', pct: 15 },
  { key: 'over', pct: 7 },
  { key: 'none', pct: 14 },
];

/** The app's four phone tabs (packages/ui TAB_ICONS). */
export const PHONE_TABS: ReadonlyArray<{ label: string; d: readonly string[] }> = [
  { label: 'Visão geral', d: ['M3 3h7v9H3z', 'M14 3h7v5h-7z', 'M14 12h7v9h-7z', 'M3 16h7v5H3z'] },
  {
    label: 'Manutenção',
    d: ['M14.7 6.3a4 4 0 0 0-5.4 5.4L3 18l3 3 6.3-6.3a4 4 0 0 0 5.4-5.4l-2.5 2.5-2.4-.6-.6-2.4z'],
  },
  { label: 'Histórico', d: ['M3 12a9 9 0 1 0 3-6.7L3 8', 'M3 3v5h5', 'M12 7v5l3 2'] },
  { label: 'Conta', d: ['M3 7h18v12H3z', 'M3 11h18', 'M7 15h4'] },
];
