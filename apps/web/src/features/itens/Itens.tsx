// Manutenção (v14, docs/screens.md#itens): segmented filters with counts, the plan caption and one table grouped
// by category (≥768: Item | Situação | Progresso | Última troca | Status | Registrar). Phones: rows with name,
// badge, status line and bar. A row opens the item dialog; "Registrar" opens the register dialog.
import { fmtInt, monthYearShortBR, normalizeText } from '@qr/core';
import { AdSlot, Button, cn, EmptyState, Input, ProgressBar, StatusBadge } from '@qr/ui';
import { useNavigate } from '@tanstack/react-router';
import type { KeyboardEvent } from 'react';
import { useMemo } from 'react';
import { Page } from '../../components/Page.tsx';
import { useBreakpoint } from '../../components/use-breakpoint.ts';
import { env } from '../../env.ts';
import { useAds } from '../../lib/ads.ts';
import { useAppModel, type ItemRow } from '../../lib/model.ts';
import { openSheet, useUi, type ItensFilter } from '../../lib/ui-store.ts';

// v14 mFilters: label colors when idle and the soft background + count chip when selected.
const FILTERS: Array<{ key: ItensFilter; label: string; fg: string; on: string; chip: string }> = [
  { key: 'todos', label: 'Todos', fg: 'text-ink-2', on: 'bg-white text-ink', chip: 'bg-line-soft text-ink-2' },
  // Idle labels use darker shades: on the --line track the v14 colors fall below AA.
  {
    key: 'atencao',
    label: 'Precisa de atenção',
    fg: 'text-warn-label',
    on: 'bg-warn-bg text-warn-fg',
    chip: 'bg-warn-bg text-warn-fg',
  },
  {
    key: 'ok',
    label: 'Em dia',
    fg: 'text-primary',
    on: 'bg-primary-tint text-primary',
    chip: 'bg-primary-tint text-primary',
  },
  { key: 'none', label: 'Sem registro', fg: 'text-ink-2', on: 'bg-white text-ink-2', chip: 'bg-line-soft text-ink-2' },
];

const COLS = 'grid-cols-[minmax(0,1.3fr)_minmax(0,1.5fr)_140px_minmax(0,0.9fr)_130px_110px]';
// The table clips overflow, so the keyboard focus ring is drawn inside the row.
const FOCUS_ROW = 'outline-none focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary';

const matches = (r: ItemRow, f: ItensFilter) =>
  f === 'todos' || (f === 'atencao' && (r.status.key === 'warn' || r.status.key === 'over')) || r.status.key === f;

function lastText(r: ItemRow): string {
  const rec = r.status.record;
  if (!rec) return '—';
  return rec.date ? `${fmtInt(rec.km)} km · ${monthYearShortBR(rec.date)}` : `${fmtInt(rec.km)} km`;
}

export function Itens() {
  const m = useAppModel();
  const navigate = useNavigate();
  const wide = useBreakpoint() !== 'mobile';
  const { itensFilter: filter, itensQuery: query, set } = useUi();
  const ads = useAds();
  const open = (id: string) => void navigate({ to: '/itens/$itemId', params: { itemId: id } });
  const register = (id: string) => openSheet({ type: 'register', itemId: id });

  const counts = useMemo(
    () => Object.fromEntries(FILTERS.map(f => [f.key, m.rows.filter(r => matches(r, f.key)).length])),
    [m.rows],
  );
  const groups = useMemo(() => {
    const q = normalizeText(query);
    const map = new Map<string, ItemRow[]>();
    for (const r of m.rows) {
      if (!matches(r, filter) || (q && !normalizeText(r.item.name).includes(q))) continue;
      map.set(r.item.categoryName, [...(map.get(r.item.categoryName) ?? []), r]);
    }
    return [...map];
  }, [m.rows, query, filter]);

  const plan = m.items.find(i => i.source.startsWith('Plano '))?.source;
  const caption = `${plan ? `Intervalos do ${plan.charAt(0).toLowerCase()}${plan.slice(1)}` : 'Média QueroRevisar'} · km estimada ${fmtInt(m.estKm)}`;
  const rowKey = (id: string) => (e: KeyboardEvent) => {
    if (e.target === e.currentTarget && (e.key === 'Enter' || e.key === ' ')) {
      e.preventDefault();
      open(id);
    }
  };

  return (
    <Page>
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-3">
        <div role="group" aria-label="Filtros" className="flex max-w-full gap-1 overflow-x-auto rounded-12 bg-line p-1">
          {FILTERS.map(f => {
            const on = filter === f.key;
            return (
              <button
                key={f.key}
                type="button"
                aria-pressed={on}
                onClick={() => set({ itensFilter: f.key })}
                className={cn(
                  'flex h-9 shrink-0 items-center gap-2 rounded-9 border-0 px-3.5 text-[14px] font-semibold whitespace-nowrap',
                  on ? cn(f.on, 'shadow-segmented') : cn('bg-transparent', f.fg),
                )}
              >
                {f.label}{' '}
                <span
                  className={cn(
                    'inline-flex h-5 min-w-[22px] items-center justify-center rounded-10 px-1.5 text-[12px] font-bold tabular-nums',
                    f.chip,
                  )}
                >
                  {counts[f.key]}
                </span>
              </button>
            );
          })}
        </div>
        <span className="text-[13.5px] text-muted">{caption}</span>
      </div>
      <Input
        aria-label="Buscar item"
        placeholder="Buscar item"
        value={query}
        className="tablet:max-w-[360px]"
        onChange={e => set({ itensQuery: e.target.value })}
      />

      {groups.length ? (
        <section
          aria-label="Itens do veículo"
          role="table"
          className="overflow-hidden rounded-18 border border-line bg-white"
        >
          {wide ? (
            <div
              role="row"
              className={cn(
                'grid gap-4 border-b border-line-soft px-6 py-3 text-[12px] font-semibold tracking-[.04em] text-subtle uppercase',
                COLS,
              )}
            >
              <span role="columnheader">Item</span>
              <span role="columnheader">Situação</span>
              <span role="columnheader">Progresso</span>
              <span role="columnheader">Última troca</span>
              <span role="columnheader">Status</span>
              <span role="columnheader" className="sr-only">
                Registrar
              </span>
            </div>
          ) : null}
          {groups.map(([name, rows]) => (
            <div key={name} role="rowgroup">
              <div role="row" className="border-b border-line-soft bg-surface-cool px-4 pt-3 pb-1.5 tablet:px-6">
                <span role="rowheader" aria-colspan={6} className="text-[13px] font-bold text-ink-2">
                  {name}
                </span>
              </div>
              {rows.map(r =>
                wide ? (
                  <div
                    key={r.item.id}
                    role="row"
                    tabIndex={0}
                    aria-label={r.item.name}
                    onClick={() => open(r.item.id)}
                    onKeyDown={rowKey(r.item.id)}
                    className={cn(
                      'grid cursor-pointer items-center gap-4 border-b border-line-soft px-6 py-[13px] hover:bg-surface-cool',
                      FOCUS_ROW,
                      COLS,
                    )}
                  >
                    <span role="cell" className="font-semibold">
                      {r.item.name}
                    </span>
                    <span role="cell" className="text-[14px] text-ink-2">
                      {r.line}
                    </span>
                    <span role="cell">
                      <ProgressBar status={r.status.key} percent={r.barPct} height={6} label={r.item.name} />
                    </span>
                    <span role="cell" className="text-[14px] text-ink-2 tabular-nums">
                      {lastText(r)}
                    </span>
                    <span role="cell">
                      <StatusBadge status={r.status.key} size="sm" className="whitespace-nowrap">
                        {r.badge}
                      </StatusBadge>
                    </span>
                    <span role="cell" className="justify-self-end">
                      <Button
                        variant="outline-neutral"
                        size="sm"
                        className="h-8 rounded-8 px-3 text-[13px] text-primary hover:bg-primary-tint"
                        onClick={e => {
                          e.stopPropagation();
                          register(r.item.id);
                        }}
                      >
                        Registrar
                      </Button>
                    </span>
                  </div>
                ) : (
                  <div
                    key={r.item.id}
                    role="row"
                    tabIndex={0}
                    aria-label={r.item.name}
                    onClick={() => open(r.item.id)}
                    onKeyDown={rowKey(r.item.id)}
                    className={cn(
                      'flex cursor-pointer flex-col gap-2 border-b border-line-soft px-4 py-3 active:bg-surface-cool',
                      FOCUS_ROW,
                    )}
                  >
                    <span role="cell" className="flex items-center justify-between gap-2.5">
                      <span className="font-semibold">{r.item.name}</span>
                      <StatusBadge status={r.status.key} size="sm" className="whitespace-nowrap">
                        {r.badge}
                      </StatusBadge>
                    </span>
                    <span role="cell" className="text-[13.5px] text-ink-2">
                      {r.line}
                    </span>
                    <span role="cell">
                      <ProgressBar status={r.status.key} percent={r.barPct} height={6} label={r.item.name} />
                    </span>
                  </div>
                ),
              )}
            </div>
          ))}
        </section>
      ) : (
        <EmptyState>Nenhum item encontrado.</EmptyState>
      )}

      {ads.show && groups.length > 0 ? (
        <AdSlot
          slot="itens-lista"
          size="in-feed"
          mode={env.adsMode}
          adsenseClient={env.adsenseClient ?? undefined}
          adsenseSlot={env.adsenseSlots.itens ?? undefined}
          onRemoveAds={ads.onRemove}
        />
      ) : null}
    </Page>
  );
}
