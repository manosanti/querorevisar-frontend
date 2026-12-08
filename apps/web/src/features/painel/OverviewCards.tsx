// Cards of the v14 overview: setup banner, "Precisa de atenção", "Gasto em {ano}", FIPE, tips and the plate
// lookup banner (docs/reference/QueroRevisar v14.dc.html, section "VISÃO GERAL").
import { api } from '@qr/api-client';
import { fipeDeltaText, KEY_ITEMS, money, moneyShort } from '@qr/core';
import { Button, cn, Icon, StatusBadge, TAB_ICONS, ProgressBar } from '@qr/ui';
import { useQuery } from '@tanstack/react-query';
import { useNavigate } from '@tanstack/react-router';
import { useState } from 'react';
import { CARD, MoreButton } from '../../components/Page.tsx';
import { qk } from '../../lib/data/query.ts';
import type { AppModel } from '../../lib/model.ts';
import { tips, yearSpend } from '../../lib/overview.ts';
import { openSheet, useUi } from '../../lib/ui-store.ts';

const KEY = new Set<string>(KEY_ITEMS);

export function SetupBanner({ m }: { m: AppModel }) {
  const n = m.unregisteredKey.length;
  if (!n) return null;
  const keyRows = m.rows.filter(r => KEY.has(r.item.name));
  return (
    <div className="flex flex-wrap items-center gap-4 rounded-16 border border-primary-line bg-primary-tint px-[18px] py-3.5">
      <div className="min-w-0 flex-[1_1_240px]">
        <div className="font-bold text-primary-strong">
          {n === 1 ? '1 item ainda sem registro' : `${n} itens ainda sem registro`}
        </div>
        <div className="text-[14px] text-primary-strong">
          Informe o km da última troca e o painel passa a avisar esses itens também.
        </div>
      </div>
      <div aria-hidden="true" className="hidden items-center gap-1 tablet:flex">
        {keyRows.map(r => (
          <span
            key={r.item.id}
            className={cn('h-1.5 w-3.5 rounded-[3px]', r.status.key === 'none' ? 'bg-border' : 'bg-primary')}
          />
        ))}
      </div>
      <Button size="sm" className="font-bold" onClick={() => openSheet({ type: 'setup' })}>
        Completar agora
      </Button>
    </div>
  );
}

export function AttentionCard({ m }: { m: AppModel }) {
  const navigate = useNavigate();
  const list = m.attention.slice(0, 3);
  return (
    <section aria-labelledby="attention-title" className={cn(CARD, 'flex flex-col gap-1')}>
      <div className="mb-1.5 flex items-center justify-between">
        <h2 id="attention-title" className="m-0 text-[16px] font-extrabold">
          Precisa de atenção
        </h2>
        <MoreButton
          onClick={() => {
            useUi.setState({ itensFilter: 'atencao', itensQuery: '', openCats: {} });
            void navigate({ to: '/itens' });
          }}
        >
          Ver todos
        </MoreButton>
      </div>
      {list.map(r => (
        <div key={r.item.id} className="flex flex-col gap-2 border-t border-line-soft py-3">
          <div className="flex items-center justify-between gap-2.5">
            <button
              type="button"
              onClick={() => void navigate({ to: '/itens/$itemId', params: { itemId: r.item.id } })}
              className="border-0 bg-transparent p-0 text-left font-bold"
            >
              {r.item.name}
            </button>
            <StatusBadge status={r.status.key} className="font-bold whitespace-nowrap">
              {r.badge}
            </StatusBadge>
          </div>
          <ProgressBar status={r.status.key} percent={r.barPct} height={8} label={r.item.name} />
          <div className="flex items-center justify-between gap-2.5">
            <span className="text-[13px] text-ink-3">{r.line}</span>
            <Button
              variant="outline"
              size="sm"
              className="h-[30px] rounded-8 px-3 text-[13px] font-bold"
              onClick={() => openSheet({ type: 'register', itemId: r.item.id })}
            >
              Registrar
            </Button>
          </div>
        </div>
      ))}
      {!list.length ? (
        <div className="border-t border-line-soft py-[22px] text-ink-3">
          Nada vencendo. A próxima troca aparece aqui quando chegar perto.
        </div>
      ) : null}
    </section>
  );
}

export function SpendCard({ m, year }: { m: AppModel; year: number }) {
  const navigate = useNavigate();
  const s = yearSpend(m.vehicleRecords, m.items, year);
  if (!s.count) return null;
  return (
    <section aria-labelledby="spend-title" className={cn(CARD, 'flex flex-col gap-3.5')}>
      <div className="flex items-center justify-between">
        <h2 id="spend-title" className="m-0 text-[16px] font-extrabold">
          Gasto em {year}
        </h2>
        <MoreButton onClick={() => void navigate({ to: '/historico' })}>Histórico</MoreButton>
      </div>
      <div className="flex flex-wrap items-baseline gap-2.5">
        <span className="font-display text-[34px] font-extrabold tabular-nums">{money(s.totalCents)}</span>
        <span className="text-ink-3">em {s.count === 1 ? '1 troca' : `${s.count} trocas`}</span>
      </div>
      {s.cats.map(c => (
        <div key={c.name} className="grid grid-cols-[76px_minmax(0,1fr)_84px] items-center gap-2.5">
          <span className="truncate font-semibold">{c.name}</span>
          <div className="h-2.5 rounded-[5px] bg-line-soft">
            <div className="h-full rounded-[5px] bg-primary" style={{ width: `${c.pct}%` }} />
          </div>
          <span className="text-right font-bold tabular-nums">{money(c.cents)}</span>
        </div>
      ))}
    </section>
  );
}

/** v14 sparkline (viewBox 400×90): R$ 300 of margin above and below, 2.5px primary line; needs 2+ months. */
function FipeChart({ values }: { values: number[] }) {
  if (values.length < 2) return null;
  const lo = Math.min(...values) - 30000;
  const hi = Math.max(...values) + 30000;
  const points = values
    .map((v, i) => `${((i * 400) / (values.length - 1)).toFixed(1)},${(86 - ((v - lo) / (hi - lo)) * 80).toFixed(1)}`)
    .join(' ');
  return (
    <svg
      viewBox="0 0 400 90"
      preserveAspectRatio="none"
      className="block h-14 w-full"
      role="img"
      aria-label={`Tabela FIPE nos últimos ${values.length} meses`}
    >
      <polyline
        points={points}
        fill="none"
        style={{ stroke: 'var(--primary)' }}
        strokeWidth={2.5}
        strokeLinejoin="round"
        vectorEffect="non-scaling-stroke"
      />
    </svg>
  );
}

export function FipeCard({ m }: { m: AppModel }) {
  const v = m.vehicle!;
  const on = (m.me?.flags.fipeCard ?? true) && !!(v.fipeBrandCode && v.fipeModelCode && v.fipeYearCode);
  const q = useQuery({
    queryKey: qk.fipe(v.id),
    queryFn: () => api.getVehicleFipe(v.id),
    enabled: on,
    staleTime: 6 * 60 * 60 * 1000,
    retry: 2,
  });
  if (!on) return null;
  return (
    <section aria-labelledby="fipe-title" className={cn(CARD, 'flex flex-col gap-1.5')}>
      <h2 id="fipe-title" className="m-0 text-[16px] font-extrabold">
        Tabela FIPE do seu {v.model}
      </h2>
      {q.data ? (
        <>
          <div className="flex flex-wrap items-baseline gap-2.5">
            <span className="font-display text-[30px] font-extrabold tabular-nums">
              {moneyShort(q.data.valueCents)}
            </span>
            <span className="rounded-20 bg-line-soft px-[9px] py-[3px] text-[12.5px] font-bold text-ink-3">
              {fipeDeltaText(q.data.deltaPct30d)}
            </span>
          </div>
          <FipeChart values={(q.data.history ?? []).map(p => p.valueCents)} />
        </>
      ) : (
        <div className="text-[14px] text-ink-3">{q.isError ? 'Tabela FIPE indisponível agora.' : 'Carregando…'}</div>
      )}
    </section>
  );
}

export function TipCard({ m }: { m: AppModel }) {
  const list = tips(m.rows);
  const [i, setI] = useState(0);
  const at = i % list.length;
  const round = 'grid h-[30px] w-[30px] place-items-center rounded-full border-0 bg-accent-fill p-0 text-accent-text';
  return (
    <section aria-label="Dica do QueroRevisar" className="flex flex-col gap-2 rounded-20 bg-accent-soft px-5 py-[18px]">
      <span className="font-extrabold text-accent-text">Dica do QueroRevisar</span>
      <span className="text-pretty text-ink" aria-live="polite">
        {list[at]}
      </span>
      {list.length > 1 ? (
        <div className="flex items-center gap-2">
          <button type="button" aria-label="Dica anterior" className={round} onClick={() => setI(at + list.length - 1)}>
            <Icon paths={TAB_ICONS.chevronLeft} size={15} strokeWidth={2.4} />
          </button>
          <button type="button" aria-label="Próxima dica" className={round} onClick={() => setI(at + 1)}>
            <Icon paths={TAB_ICONS.chevronRight} size={15} strokeWidth={2.4} />
          </button>
          <span className="text-[12.5px] text-accent-text">
            {at + 1} de {list.length}
          </span>
        </div>
      ) : null}
    </section>
  );
}

export function LookupBanner({ m }: { m: AppModel }) {
  const navigate = useNavigate();
  const [plate, setPlate] = useState('');
  return (
    <section
      aria-label="Consultar placa"
      className="flex flex-wrap items-center gap-6 rounded-20 bg-band px-6 py-5 text-white"
    >
      <div className="min-w-0 flex-[1_1_300px]">
        <div className="font-display text-[22px] font-extrabold text-balance [font-stretch:108%]">
          Vai comprar um usado? Confira a placa antes.
        </div>
        <div className="text-[14px] text-on-band">
          Leilão, roubo, financiamento e débitos. Você tem {m.creditsLabel}.
        </div>
      </div>
      <label className="flex w-full min-w-0 flex-col overflow-hidden rounded-10 border-[3px] border-plate-ink bg-white tablet:w-auto tablet:flex-[0_1_260px]">
        <span className="flex h-[18px] items-center justify-center bg-plate-blue text-[10px] font-extrabold tracking-[.2em] text-white">
          BRASIL
        </span>
        <input
          value={plate}
          onChange={e =>
            setPlate(
              e.target.value
                .toUpperCase()
                .replace(/[^A-Z0-9]/g, '')
                .slice(0, 7),
            )
          }
          placeholder="ABC1D23"
          maxLength={7}
          aria-label="Placa"
          className="h-[50px] border-0 bg-white text-center font-display text-[32px] font-extrabold tracking-[.1em] text-plate-ink uppercase outline-none [font-stretch:75%] placeholder:text-subtle"
        />
      </label>
      <Button
        variant="accent"
        size="xl"
        className="w-full gap-1.5 tablet:w-auto"
        onClick={() => {
          // The plate goes through the UI store, never the URL (it would reach analytics).
          useUi.setState({ pendingPlate: plate || null });
          void navigate({ to: '/consultas', search: { modo: 'outro' } });
        }}
      >
        Consultar
        <Icon paths={TAB_ICONS.chevronRight} size={17} strokeWidth={2.6} />
      </Button>
    </section>
  );
}
