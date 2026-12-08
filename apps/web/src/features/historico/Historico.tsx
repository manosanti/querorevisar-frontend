// Histórico (v14, docs/screens.md#histórico): month strip of the year, then one card with the filters, the
// totals and the table (≥768: Data | Item | Onde | Km | Custo) or a list on phones. The vehicle selector with
// "Todos os veículos" shows only with more than one vehicle.
import { dateShortBR, fmtInt, money, moneyShort, normalizeText } from '@qr/core';
import type { MaintenanceRecord, Vehicle } from '@qr/api-client';
import { AdSlot, Icon, ICON_PATHS, Input, Notice, PlusIcon, VehicleImage, cn } from '@qr/ui';
import { useNavigate } from '@tanstack/react-router';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Page } from '../../components/Page.tsx';
import { useBreakpoint } from '../../components/use-breakpoint.ts';
import { env } from '../../env.ts';
import { useAds } from '../../lib/ads.ts';
import { useCatalog } from '../../lib/data/catalog.ts';
import { useAppModel } from '../../lib/model.ts';
import { FREE_HISTORY_NOTICE, withinPlan } from '../../lib/history.ts';
import { monthTotals, spendDate } from '../../lib/overview.ts';
import { addVehicleOrPaywall } from '../../lib/navigation.ts';
import { useUi, type HistFilter } from '../../lib/ui-store.ts';

const FILTERS: Array<[HistFilter, string]> = [
  ['todos', 'Todas'],
  ['mec', 'No mecânico'],
  ['casa', 'Em casa'],
  ['custo', 'Com custo'],
];
const COLS = 'grid-cols-[120px_minmax(0,1.6fr)_minmax(0,1fr)_110px_110px]';
const MONTHS = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];
const typeLabel = (v: Vehicle) => (v.type === 'moto' ? 'Moto' : 'Carro');

interface Entry {
  record: MaintenanceRecord;
  vehicle: Vehicle;
  name: string;
  category: string;
}

function VehiclePicker({ all, onAll }: { all: boolean; onAll: (all: boolean) => void }) {
  const m = useAppModel();
  const navigate = useNavigate();
  const setActive = useUi(s => s.setActiveVehicle);
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const vehicle = m.vehicle!;
  const many = m.vehicles.length > 1;

  useEffect(() => {
    if (!open) return;
    const onDoc = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('mousedown', onDoc);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDoc);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const option = (
    key: string,
    selected: boolean,
    onPick: () => void,
    lead: React.ReactNode,
    name: string,
    sub: string,
  ) => (
    <button
      key={key}
      type="button"
      role="option"
      aria-selected={selected}
      onClick={onPick}
      className={cn(
        'flex w-full items-center gap-3 rounded-10 border-0 p-2 text-left',
        selected ? 'bg-primary-tint' : 'bg-transparent',
      )}
    >
      <span className="flex h-10 w-10 flex-none items-center justify-center">{lead}</span>
      <span className="min-w-0 flex-1">
        <span className="block text-[15px] font-semibold">{name}</span>
        <span className="block text-[13px] text-muted">{sub}</span>
      </span>
      {selected ? <Icon paths={ICON_PATHS.check} strokeWidth={2.4} className="text-primary" /> : null}
    </button>
  );

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen(o => !o)}
        aria-expanded={open}
        aria-haspopup="listbox"
        className="flex w-full items-center gap-3 rounded-14 border border-line bg-white py-2 pr-[14px] pl-2 text-left hover:border-primary"
      >
        <span className="flex h-12 w-12 flex-none items-center justify-center overflow-hidden rounded-10 bg-surface-1">
          {all && many ? (
            <span className="flex">
              <VehicleImage type="car" size={28} className="-mr-2" />
              <VehicleImage type="moto" size={28} />
            </span>
          ) : (
            <VehicleImage type={vehicle.type} size={44} />
          )}
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-[12px] text-muted">Veículo</span>
          <span className="block text-[16px] font-semibold">
            {all && many ? 'Todos os veículos' : `${vehicle.brand} ${vehicle.model}`}
          </span>
        </span>
        <Icon
          paths={ICON_PATHS.chevronDown}
          className="transition-transform duration-200"
          style={{ transform: open ? 'rotate(180deg)' : 'none' }}
        />
      </button>
      {open ? (
        <div className="absolute top-[calc(100%+6px)] right-0 left-0 z-5 rounded-14 border border-line bg-white p-1.5 shadow-popover">
          <div role="listbox" aria-label="Veículo">
            {many
              ? option(
                  'all',
                  all,
                  () => {
                    onAll(true);
                    setOpen(false);
                  },
                  <span className="text-[13px] font-bold text-primary">Todos</span>,
                  'Todos os veículos',
                  `${m.vehicles.length} veículos`,
                )
              : null}
            {m.vehicles.map(v =>
              option(
                v.id,
                !(all && many) && v.id === vehicle.id,
                () => {
                  onAll(false);
                  setActive(v.id);
                  setOpen(false);
                },
                <VehicleImage type={v.type} size={40} />,
                `${v.brand} ${v.model}`,
                `${v.year} · ${typeLabel(v)}`,
              ),
            )}
          </div>
          <button
            type="button"
            onClick={() => {
              setOpen(false);
              addVehicleOrPaywall(m, navigate);
            }}
            className="mt-1 flex w-full items-center gap-3 border-0 border-t border-border bg-transparent px-2 py-2.5 text-left text-[15px] font-semibold text-primary"
          >
            <span className="flex h-10 w-10 flex-none items-center justify-center rounded-full bg-primary text-white">
              <PlusIcon />
            </span>
            Adicionar veículo
          </button>
        </div>
      ) : null}
    </div>
  );
}

export function Historico() {
  const m = useAppModel();
  const navigate = useNavigate();
  const wide = useBreakpoint() !== 'mobile';
  const { histVehicle, histFilter: filter, histQuery: query, set, setActiveVehicle } = useUi();
  const [month, setMonth] = useState<number | null>(null);
  const { data: catalogFile } = useCatalog();
  const ads = useAds();
  const vehicle = m.vehicle!;
  const many = m.vehicles.length > 1;
  const all = histVehicle === 'all' && many;
  const year = new Date().getFullYear();

  const names = useMemo(() => {
    const map = new Map<string, { name: string; category: string }>();
    for (const c of catalogFile?.catalog.categories ?? [])
      for (const it of c.items) map.set(it.id, { name: it.name, category: c.name });
    return map;
  }, [catalogFile]);

  const { pool, total, hiddenByPlan } = useMemo(() => {
    const sources = all ? m.vehicles : [vehicle];
    const byId = new Map(sources.map(v => [v.id, v] as const));
    let pool: Entry[] = m.records
      .filter(r => byId.has(r.vehicleId))
      .map(r => {
        const n = names.get(r.itemId);
        return { record: r, vehicle: byId.get(r.vehicleId)!, name: n?.name ?? 'Item', category: n?.category ?? '' };
      });
    const total = pool.length;
    const kept = new Set(
      withinPlan(
        pool.map(p => p.record),
        m.plan,
      ),
    );
    pool = pool.filter(p => kept.has(p.record));
    return { pool, total, hiddenByPlan: pool.length < total };
  }, [all, m.vehicles, m.records, m.plan, vehicle, names]);

  const months = useMemo(
    () =>
      monthTotals(
        pool.map(p => p.record),
        year,
      ),
    [pool, year],
  );
  const top = Math.max(1, ...months);

  const visible = useMemo(() => {
    const q = normalizeText(query);
    const ym = month === null ? null : `${year}-${String(month + 1).padStart(2, '0')}`;
    return pool
      .filter(
        p =>
          (!ym || (spendDate(p.record) ?? '').startsWith(ym)) &&
          (!q || normalizeText(`${p.name} ${p.record.brand ?? ''} ${p.category}`).includes(q)) &&
          (filter === 'todos' ||
            (filter === 'casa' && p.record.where !== 'shop') ||
            (filter === 'mec' && p.record.where === 'shop') ||
            (filter === 'custo' && !!p.record.costCents)),
      )
      .sort((a, b) => (b.record.date ?? '').localeCompare(a.record.date ?? '') || b.record.km - a.record.km);
  }, [pool, query, filter, month, year]);

  const open = (e: Entry) => {
    if (e.vehicle.id !== vehicle.id) setActiveVehicle(e.vehicle.id);
    void navigate({ to: '/itens/$itemId', params: { itemId: e.record.itemId } });
  };
  const spent = visible.reduce((sum, e) => sum + (e.record.costCents ?? 0), 0);
  const placeBadge = (e: Entry) => (
    <span
      className={cn(
        'rounded-20 px-[9px] py-[3px] text-[12.5px] font-semibold whitespace-nowrap',
        e.record.where === 'shop' ? 'bg-primary-tint text-primary' : 'bg-warn-bg text-warn-fg',
      )}
    >
      {e.record.where === 'shop' ? 'No mecânico' : 'Em casa'}
    </span>
  );
  const sub = (e: Entry) => [all ? e.vehicle.model : null, e.record.brand].filter(Boolean).join(' · ');

  return (
    <Page>
      {many ? (
        <div className="tablet:max-w-[380px]">
          <VehiclePicker all={all} onAll={v => set({ histVehicle: v ? 'all' : 'active' })} />
        </div>
      ) : null}

      <div className="flex gap-2 overflow-x-auto pb-0.5" role="group" aria-label={`Gasto por mês em ${year}`}>
        {months.map((v, i) => {
          const on = month === i;
          return (
            <button
              key={i}
              type="button"
              aria-pressed={on}
              aria-label={`${MONTHS[i]} ${v ? moneyShort(v) : 'sem gasto'}`}
              onClick={() => setMonth(on ? null : i)}
              className={cn(
                'flex h-[118px] flex-[0_0_64px] flex-col items-center justify-between rounded-14 bg-white p-2.5 tablet:flex-[1_0_84px]',
                on ? 'border-2 border-primary' : 'border border-line',
              )}
            >
              <span className="text-[12.5px] font-semibold text-muted">{MONTHS[i]}</span>
              <span aria-hidden="true" className="flex h-11 w-7 items-end">
                <span
                  className={cn(
                    'min-h-[3px] w-full rounded-[5px]',
                    on ? 'bg-primary' : v ? 'bg-primary-line' : 'bg-line-soft',
                  )}
                  style={{ height: `${Math.round((v / top) * 100)}%` }}
                />
              </span>
              <span className={cn('text-[13px] font-bold tabular-nums', v ? 'text-ink' : 'text-none-fg')}>
                {v ? moneyShort(v) : '—'}
              </span>
            </button>
          );
        })}
      </div>

      <Input
        aria-label="Buscar troca, peça ou marca"
        placeholder="Buscar troca, peça ou marca"
        value={query}
        className="tablet:max-w-[360px]"
        onChange={e => set({ histQuery: e.target.value })}
      />

      <section aria-label="Trocas registradas" className="overflow-hidden rounded-18 border border-line bg-white">
        <div className="flex flex-wrap items-center gap-4 border-b border-line-soft px-4 py-3.5 tablet:px-6">
          <div className="flex gap-1.5 overflow-x-auto" role="group" aria-label="Filtros">
            {FILTERS.map(([key, label]) => (
              <button
                key={key}
                type="button"
                aria-pressed={filter === key}
                onClick={() => set({ histFilter: key })}
                className={cn(
                  'h-[34px] shrink-0 rounded-[17px] bg-white px-3 text-[13.5px] font-semibold whitespace-nowrap',
                  filter === key ? 'border-2 border-primary' : 'border border-border',
                )}
              >
                {label}
              </button>
            ))}
          </div>
          <div className="ml-auto flex gap-[22px] text-[14px]">
            <span>
              <span className="text-muted">Trocas</span> <b className="tabular-nums">{visible.length}</b>
            </span>
            <span>
              <span className="text-muted">Gasto informado</span> <b className="tabular-nums">{money(spent)}</b>
            </span>
          </div>
        </div>
        {wide ? (
          <div
            className={cn(
              'grid gap-4 border-b border-line-soft px-6 py-2.5 text-[12px] font-semibold tracking-[.04em] text-subtle uppercase',
              COLS,
            )}
          >
            <span>Data</span>
            <span>Item</span>
            <span>Onde</span>
            <span className="text-right">Km</span>
            <span className="text-right">Custo</span>
          </div>
        ) : null}
        {visible.map((e, i) => (
          <div key={e.record.id}>
            {wide ? (
              <button
                type="button"
                onClick={() => open(e)}
                className={cn(
                  'grid w-full items-center gap-4 border-0 border-b border-line-soft bg-transparent px-6 py-[13px] text-left hover:bg-surface-cool focus-visible:-outline-offset-2',
                  COLS,
                )}
              >
                <span className="text-[14px] text-ink-2">{e.record.date ? dateShortBR(e.record.date) : '—'}</span>
                <span className="min-w-0">
                  <span className="block font-semibold">{e.name}</span>
                  {sub(e) ? <span className="block text-[12.5px] text-muted">{sub(e)}</span> : null}
                </span>
                <span>{placeBadge(e)}</span>
                <span className="text-right text-ink-2 tabular-nums">{fmtInt(e.record.km)}</span>
                <span className="text-right font-bold tabular-nums">
                  {e.record.costCents ? money(e.record.costCents) : '—'}
                </span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => open(e)}
                className="flex w-full items-center gap-3 border-0 border-b border-line-soft bg-transparent px-4 py-3.5 text-left active:bg-surface-cool focus-visible:-outline-offset-2"
              >
                {all ? <VehicleImage type={e.vehicle.type} size={40} alt={e.vehicle.model} /> : null}
                <div className="min-w-0 flex-1">
                  <div className="text-[15.5px] font-semibold">{e.name}</div>
                  <div className="text-[13px] text-muted">
                    {[
                      e.record.date ? dateShortBR(e.record.date) : 'Data não informada',
                      e.record.where === 'shop' ? 'No mecânico' : 'Em casa',
                      e.record.brand,
                    ]
                      .filter(Boolean)
                      .join(' · ')}
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-[15px] font-semibold tabular-nums">{fmtInt(e.record.km)} km</div>
                  <div className="text-[13px] font-bold tabular-nums">
                    {e.record.costCents ? money(e.record.costCents) : ''}
                  </div>
                </div>
              </button>
            )}
            {i === 1 && ads.show ? (
              <div className="m-2.5 flex items-center gap-3 rounded-16 border border-line p-[14px]">
                <div className="h-[52px] w-[52px] flex-none rounded-12 bg-surface-2" />
                <div className="min-w-0 flex-1">
                  <div className="text-[11.5px] font-semibold tracking-[.04em] text-subtle uppercase">Patrocinado</div>
                  <div className="text-[15px] font-semibold">Óleo 5W30 sintético 1 L</div>
                  <div className="text-[13px] text-muted">Compatível com {vehicle.model} · Loja parceira</div>
                </div>
                <div className="text-[15px] font-bold whitespace-nowrap tabular-nums">R$ 42,90</div>
              </div>
            ) : null}
          </div>
        ))}
        {visible.length === 0 ? (
          <div className="px-6 py-8 text-center text-muted">
            {total ? 'Nenhuma troca neste filtro.' : 'Nenhuma troca registrada ainda.'}
          </div>
        ) : null}
      </section>

      {ads.show && visible.length > 0 ? (
        <AdSlot
          slot="historico-rodape"
          size="in-feed"
          mode={env.adsMode}
          adsenseClient={env.adsenseClient ?? undefined}
          adsenseSlot={env.adsenseSlots.historico ?? undefined}
          onRemoveAds={ads.onRemove}
        />
      ) : null}
      {m.plan === 'free' && hiddenByPlan ? (
        <Notice className="rounded-16 px-4 py-[14px]">{FREE_HISTORY_NOTICE}</Notice>
      ) : null}
    </Page>
  );
}
