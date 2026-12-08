// Consultar placa (v14, docs/screens.md#consultas): navy hero with the Mercosul plate, owner switch and CTA,
// the product chooser (full report + the five parts), the risks and the previous lookups.
import { api, ApiError, NetworkError, type LookupProduct as ApiProduct } from '@qr/api-client';
import {
  CREDIT_PACKS,
  credTxt,
  isValidPlate,
  LOOKUP_PRODUCTS,
  lookupPriceCents,
  lookupProduct,
  money,
  PLATE_ERROR,
  type LookupProductId,
} from '@qr/core';
import { Button, cn, Icon, ICON_PATHS, PlateTag, toast } from '@qr/ui';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from '@tanstack/react-router';
import { useState } from 'react';
import { Page } from '../../components/Page.tsx';
import { track } from '../../lib/analytics.ts';
import { qk } from '../../lib/data/query.ts';
import { refreshState } from '../../lib/data/sync.ts';
import { useAppModel } from '../../lib/model.ts';
import { openSheet, useUi } from '../../lib/ui-store.ts';
import { lookupDate } from './ConsultaResult.tsx';

type Mode = 'other' | 'mine';

const fallbackProducts: ApiProduct[] = LOOKUP_PRODUCTS.map(p => ({
  id: p.id,
  name: p.name,
  desc: p.desc,
  credits: p.credits,
  priceCents: lookupPriceCents(p),
  tag: p.tag ?? null,
  parts: p.parts,
}));

/** The plate typed in the overview banner, read once (it never travels in the URL). */
function takePendingPlate(): string {
  const plate = useUi.getState().pendingPlate ?? '';
  if (plate) useUi.setState({ pendingPlate: null });
  return plate;
}

export function ConsultaForm({ initialMode, onClose }: { initialMode: Mode; onClose: () => void }) {
  const m = useAppModel();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const vehicle = m.vehicle!;
  const [mode, setMode] = useState<Mode>(initialMode);
  const [plate, setPlate] = useState(() => (initialMode === 'mine' ? (vehicle.plate ?? '') : takePendingPlate()));
  const [product, setProduct] = useState<LookupProductId>(initialMode === 'mine' ? 'debitos' : 'laudo');
  const [busy, setBusy] = useState(false);
  const [plateErr, setPlateErr] = useState(false);

  const { data: products = fallbackProducts } = useQuery({
    queryKey: qk.lookupProducts(),
    queryFn: () => api.listLookupProducts(),
    staleTime: 60 * 60 * 1000,
    placeholderData: fallbackProducts,
  });
  const selected = products.find(p => p.id === product) ?? products[0]!;
  const need = Math.max(0, selected.credits - m.credits);
  const history = m.lookups;

  const switchMode = (next: Mode) => {
    setMode(next);
    setPlate(next === 'mine' ? (vehicle.plate ?? '') : '');
  };

  const run = async () => {
    if (busy) return;
    if (!isValidPlate(plate)) {
      setPlateErr(true);
      return;
    }
    if (need) {
      openSheet({ type: 'credits', need });
      return;
    }
    setBusy(true);
    try {
      const result = await api.createLookup({
        plate,
        product,
        mine: mode === 'mine',
        vehicleId: mode === 'mine' ? vehicle.id : null,
      });
      qc.setQueryData(qk.lookup(result.id), result);
      track('lookup_run', { product, mine: mode === 'mine' });
      void refreshState();
      void navigate({ to: '/consultas/$id', params: { id: result.id }, replace: true });
    } catch (err) {
      if (err instanceof ApiError && err.problem.code === 'insufficient-credits') {
        openSheet({ type: 'credits', need: err.problem.missing ?? need });
      } else if (err instanceof ApiError) {
        toast(err.problem.title, 'err');
      } else if (err instanceof NetworkError) {
        toast('Sem conexão. A consulta precisa de internet.', 'err');
      } else {
        toast('Não foi possível consultar agora. Tente de novo.', 'err');
      }
    } finally {
      setBusy(false);
    }
  };

  const unit = Math.min(...CREDIT_PACKS.map(p => p.priceCents / p.credits));
  const cta = busy
    ? 'Consultando…'
    : !selected.credits
      ? 'Consultar grátis'
      : need
        ? 'Comprar créditos para consultar'
        : `Consultar por ${credTxt(selected.credits)}`;
  const balance = need
    ? `Faltam ${need} créditos para esta consulta.`
    : `Saldo depois da consulta: ${credTxt(m.credits - selected.credits)}`;
  const laudo = products.find(p => p.id === 'laudo');
  const others = products.filter(p => p.id !== 'laudo');
  const ring = (on: boolean) => (on ? 'border-2 border-primary' : 'border border-line');

  return (
    <Page>
      <section
        aria-label="Consultar placa"
        className="relative flex flex-wrap items-center gap-10 overflow-hidden rounded-24 bg-band px-6 py-8 text-white tablet:px-11 tablet:pt-10 tablet:pb-9"
      >
        <svg
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 h-full w-full"
          preserveAspectRatio="none"
          viewBox="0 0 1000 500"
        >
          <path
            d="M560 500 760 0"
            style={{ stroke: 'var(--white)' }}
            strokeOpacity=".07"
            strokeWidth={3}
            strokeDasharray="34 30"
          />
          <path d="M420 500 700 0" style={{ stroke: 'var(--white)' }} strokeOpacity=".05" strokeWidth={2} />
        </svg>
        <div className="relative flex min-w-0 flex-[1_1_420px] flex-col gap-5">
          <h2 className="m-0 font-display text-[32px] leading-[1.02] font-extrabold tracking-[-0.02em] text-balance [font-stretch:112%] tablet:text-[44px]">
            Saiba o passado do carro antes de pagar por ele
          </h2>
          <p className="m-0 max-w-[520px] text-[17px] text-pretty text-on-band">
            Digite a placa e veja leilão, sinistro, financiamento, roubo e débitos em um laudo só.
          </p>
          <div className="flex flex-wrap items-stretch gap-3.5">
            <label
              className={cn(
                'flex w-full min-w-0 flex-col overflow-hidden rounded-12 border-[3px] bg-white shadow-hero-media tablet:w-auto tablet:min-w-[280px] tablet:flex-[0_1_380px]',
                plateErr ? 'border-gauge-over' : 'border-plate-ink',
              )}
            >
              <span className="flex h-[26px] items-center justify-between bg-plate-blue px-2.5 text-[11px] font-extrabold tracking-[.2em] text-white">
                <span className="w-[22px]" />
                <span>BRASIL</span>
                <svg aria-hidden="true" width="22" height="15" viewBox="0 0 22 15">
                  <rect width="22" height="15" style={{ fill: 'var(--flag-green)' }} />
                  <path d="M11 2 20 7.5 11 13 2 7.5z" style={{ fill: 'var(--flag-yellow)' }} />
                  <circle cx="11" cy="7.5" r="3.2" style={{ fill: 'var(--plate-blue)' }} />
                </svg>
              </span>
              <input
                value={plate}
                onChange={e => {
                  setPlate(
                    e.target.value
                      .toUpperCase()
                      .replace(/[^A-Z0-9]/g, '')
                      .slice(0, 7),
                  );
                  setPlateErr(false);
                }}
                placeholder="ABC1D23"
                maxLength={7}
                aria-label="Placa do veículo"
                aria-invalid={plateErr || undefined}
                className="h-[78px] min-w-0 border-0 bg-white text-center font-display text-[42px] font-extrabold tracking-[.1em] text-plate-ink uppercase outline-none [font-stretch:75%] placeholder:text-subtle tablet:text-[50px]"
              />
            </label>
            <div className="flex min-w-0 flex-[1_1_200px] flex-col justify-center gap-2.5">
              <div
                className="grid grid-cols-2 gap-1 rounded-12 bg-on-band-fill p-1"
                role="group"
                aria-label="De quem é o veículo"
              >
                {(['other', 'mine'] as const).map(k => (
                  <button
                    key={k}
                    type="button"
                    aria-pressed={mode === k}
                    onClick={() => switchMode(k)}
                    className={cn(
                      'h-10 truncate rounded-9 border-0 px-2 font-bold',
                      mode === k ? 'bg-white text-band' : 'bg-transparent text-on-band-2',
                    )}
                  >
                    {k === 'other' ? 'Outro veículo' : `Meu ${vehicle.model}`}
                  </button>
                ))}
              </div>
              <Button variant="accent" size="xl" block loading={busy} className="gap-2" onClick={() => void run()}>
                {cta}
                {busy ? null : <Icon paths={ICON_PATHS.chevronRight} size={17} strokeWidth={2.6} />}
              </Button>
            </div>
          </div>
          {plateErr ? <div className="-mt-2 text-[14px] font-bold text-on-band-error">{PLATE_ERROR}</div> : null}
          <div className="flex flex-wrap items-center gap-x-[18px] gap-y-2 text-[13.5px] text-on-band">
            <span>{balance}</span>
            <button
              type="button"
              onClick={() => openSheet({ type: 'credits' })}
              className="border-0 bg-transparent p-0 font-bold text-accent-light"
            >
              Comprar créditos
            </button>
          </div>
        </div>
        <SampleReport />
      </section>

      <section aria-labelledby="pick-title" className="flex flex-col gap-4">
        <div className="flex flex-wrap items-baseline justify-between gap-3">
          <h2
            id="pick-title"
            className="m-0 font-display text-[22px] font-extrabold [font-stretch:108%] tablet:text-[26px]"
          >
            Escolha o que consultar
          </h2>
          <span className="text-ink-3">1 crédito sai a partir de {money(Math.round(unit))}</span>
        </div>
        <div className="flex flex-wrap items-stretch gap-3.5">
          {laudo ? (
            <button
              type="button"
              aria-pressed={product === 'laudo'}
              onClick={() => setProduct('laudo')}
              className={cn(
                'flex min-w-0 flex-[1_1_360px] flex-col gap-3.5 rounded-20 bg-white p-6 text-left shadow-card-pick',
                ring(product === 'laudo'),
              )}
            >
              <span className="flex flex-wrap items-center justify-between gap-2.5">
                <span className="rounded-20 bg-primary-tint px-2.5 py-1 text-[12px] font-extrabold tracking-[.05em] text-primary uppercase">
                  Recomendado antes de comprar
                </span>
                <span className="rounded-20 bg-success-bg px-2.5 py-1 text-[13px] font-bold text-success">
                  Economiza 2 créditos
                </span>
              </span>
              <span className="flex items-center justify-between gap-3.5">
                <span className="font-display text-[26px] leading-[1.1] font-extrabold [font-stretch:108%]">
                  {laudo.name}
                </span>
                <span className="flex h-[88px] w-[88px] flex-none items-center justify-center rounded-22 bg-primary-tint text-primary">
                  <Icon paths={[PRODUCT_ICON.restricoes!]} size={40} strokeWidth={1.8} />
                </span>
              </span>
              <span className="grid grid-cols-2 gap-x-4 gap-y-2">
                {LAUDO_ITEMS.map(li => (
                  <span key={li} className="flex items-center gap-2">
                    <Icon paths={ICON_PATHS.check} size={16} strokeWidth={2.6} className="shrink-0 text-primary" />
                    {li}
                  </span>
                ))}
              </span>
              <span className="mt-auto flex items-baseline gap-2.5 border-t border-line-soft pt-3.5">
                <span className="font-display text-[30px] font-extrabold">{credTxt(laudo.credits)}</span>
                <span className="text-ink-3">a partir de {money(Math.round(unit * laudo.credits))}</span>
              </span>
            </button>
          ) : null}
          <div className="grid min-w-0 flex-[1_1_420px] grid-cols-2 gap-3">
            {others.map(p => {
              const look = PRODUCT_LOOK[p.id] ?? PRODUCT_LOOK.basica!;
              return (
                <button
                  key={p.id}
                  type="button"
                  aria-pressed={product === p.id}
                  onClick={() => setProduct(p.id)}
                  className={cn(
                    'flex min-w-0 flex-col gap-1.5 rounded-16 bg-white p-4 text-left',
                    ring(product === p.id),
                  )}
                >
                  <span className="flex items-center gap-2.5">
                    <span
                      className={cn('flex h-[34px] w-[34px] flex-none items-center justify-center rounded-10', look)}
                    >
                      <Icon paths={[PRODUCT_ICON[p.id] ?? PRODUCT_ICON.basica!]} size={18} />
                    </span>
                    <span className="flex-1 leading-[1.2] font-bold">{p.name}</span>
                  </span>
                  <span className="text-[13px] text-pretty text-ink-3">{p.desc}</span>
                  <span className={cn('mt-auto font-extrabold', p.credits ? 'text-ink' : 'text-success')}>
                    {p.credits ? credTxt(p.credits) : 'Grátis'}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      <section
        aria-labelledby="risks-title"
        className="flex flex-col gap-[18px] rounded-24 border border-line bg-white p-7"
      >
        <h2 id="risks-title" className="m-0 font-display text-[22px] font-extrabold [font-stretch:108%]">
          O que o vendedor nem sempre conta
        </h2>
        <div className="grid grid-cols-[repeat(auto-fit,minmax(min(210px,100%),1fr))] gap-3.5">
          {RISKS.map(k => (
            <div key={k.t} className="flex flex-col gap-2 rounded-16 bg-surface-cool p-[18px]">
              <span className={cn('flex h-[60px] w-[60px] items-center justify-center rounded-18', k.look)}>
                <Icon paths={[k.icon]} size={28} strokeWidth={1.8} />
              </span>
              <span className="text-[16px] font-extrabold">{k.t}</span>
              <span className="text-[13.5px] text-pretty text-ink-3">{k.d}</span>
            </div>
          ))}
        </div>
      </section>

      {m.plan === 'free' ? (
        <div className="flex items-center gap-3 rounded-16 border border-line bg-white px-4 py-3">
          <div className="flex-1 text-[14px] text-pretty text-ink-2">
            No Premium você ganha 2 créditos de consulta todo mês.
          </div>
          <button
            type="button"
            onClick={() => {
              onClose();
              void navigate({ to: '/conta' });
            }}
            className="border-0 bg-transparent py-1.5 text-[14px] font-semibold whitespace-nowrap text-primary underline"
          >
            Ver Premium
          </button>
        </div>
      ) : null}

      {history.length ? (
        <section aria-labelledby="history-title" className="flex flex-col gap-3">
          <div>
            <h2 id="history-title" className="m-0 text-[16px] font-extrabold">
              Consultas anteriores
            </h2>
            <div className="text-[13.5px] text-muted">Abrir de novo não gasta crédito.</div>
          </div>
          <div className="grid grid-cols-[repeat(auto-fill,minmax(min(300px,100%),1fr))] gap-3">
            {history.slice(0, 8).map(h => (
              <button
                key={h.id}
                type="button"
                onClick={() => {
                  track('lookup_reopened', { product: h.product });
                  void navigate({ to: '/consultas/$id', params: { id: h.id } });
                }}
                className="flex items-center gap-3 rounded-16 border border-line bg-white px-4 py-3.5 text-left hover:border-primary"
              >
                <PlateTag plate={h.plate} />
                <span className="min-w-0 flex-1">
                  <span className="block font-bold">
                    {h.model} {h.year}
                  </span>
                  <span className="block text-[13px] text-ink-3">
                    {lookupProduct(h.product).name} · {lookupDate(h.createdAt)}
                  </span>
                </span>
              </button>
            ))}
          </div>
        </section>
      ) : null}
    </Page>
  );
}

const LAUDO_ITEMS = [
  'Roubo e furto',
  'Financiamento',
  'Leilão e sinistro',
  'Débitos e multas',
  'Dados da placa',
  'Valor FIPE',
];
// v14 PVIS: icon path and tint per product (the 3D slots of the prototype use these line icons).
const PRODUCT_ICON: Record<string, string> = {
  restricoes: 'M12 3 4 6v6c0 5 3.5 8 8 9 4.5-1 8-4 8-9V6z',
  leilao: 'M14 4l6 6M4 20l8-8M10 6l8 8M8 8l8-4 4 4-4 8z',
  debitos: 'M4 5h16v14H4zM4 9h16M8 14h3',
  basica: 'M2 7h20v10H2zM6 12h6',
  fipe: 'M4 19V9M10 19V5M16 19v-7M22 19H2',
};
const PRODUCT_LOOK: Record<string, string> = {
  restricoes: 'bg-primary-tint text-primary',
  leilao: 'bg-accent-soft text-accent-text',
  debitos: 'bg-over-bg text-over-fg',
  basica: 'bg-line-soft text-ink-3',
  fipe: 'bg-success-bg text-success',
};
const RISKS = [
  {
    t: 'Passou por leilão',
    d: 'Carro de leilão costuma valer menos na revenda e pode ter seguro recusado.',
    icon: PRODUCT_ICON.leilao!,
    look: PRODUCT_LOOK.leilao!,
  },
  {
    t: 'Ainda está financiado',
    d: 'Com alienação ativa, a transferência trava até a dívida ser quitada.',
    icon: 'M6 11h12v10H6zM8 11V7a4 4 0 0 1 8 0v4',
    look: PRODUCT_LOOK.restricoes!,
  },
  {
    t: 'Tem débito no Detran',
    d: 'IPVA e multas em aberto vão junto com o carro para o novo dono.',
    icon: PRODUCT_ICON.debitos!,
    look: PRODUCT_LOOK.debitos!,
  },
  {
    t: 'Foi roubado ou furtado',
    d: 'Registro de roubo pode levar à apreensão, mesmo depois da compra.',
    icon: 'M12 9v4M12 17h.01M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z',
    look: PRODUCT_LOOK.debitos!,
  },
];

/** v14 "Exemplo de laudo": a tilted sample report next to the plate (hidden on phones). */
function SampleReport() {
  const row = (k: string, v: string, tone: 'ok' | 'warn' | 'over') => (
    <div key={k} className="flex items-center justify-between gap-2.5 border-t border-line-soft px-0.5 py-2">
      <span className="text-ink-3">{k}</span>
      <span
        className={cn(
          'rounded-20 px-2.5 py-[3px] text-[13px] font-bold',
          tone === 'ok'
            ? 'bg-success-bg text-success'
            : tone === 'warn'
              ? 'bg-accent-soft text-accent-text'
              : 'bg-over-bg text-over-label',
        )}
      >
        {v}
      </span>
    </div>
  );
  return (
    <div aria-hidden="true" className="relative ml-auto hidden min-w-[300px] flex-[0_1_380px] tablet:block">
      <div className="absolute -top-3 left-[22px] z-[1] rounded-6 bg-accent px-2.5 py-1 text-[12px] font-extrabold tracking-[.06em] text-accent-ink uppercase">
        Exemplo de laudo
      </div>
      <div className="flex rotate-[1.4deg] flex-col gap-3 rounded-18 bg-white px-5 pt-[22px] pb-4 text-ink shadow-modal">
        <div className="flex items-center gap-3">
          <PlateTag plate="QRT3C57" />
          <span className="flex-1">
            <span className="block font-bold">Chevrolet Onix LT 2021</span>
            <span className="block text-[12.5px] text-ink-3">FIPE R$ 98.740</span>
          </span>
        </div>
        <div className="rounded-12 bg-over-bg px-3.5 py-2.5 font-bold text-over-label">
          2 pontos de atenção encontrados
        </div>
        {row('Roubo e furto', 'Nada consta', 'ok')}
        {row('Financiamento', 'Nada consta', 'ok')}
        {row('Leilão', 'Consta em 2023', 'over')}
        {row('Débitos', 'R$ 412,30 em aberto', 'warn')}
        {row('Valor FIPE', 'R$ 98.740', 'ok')}
      </div>
    </div>
  );
}
