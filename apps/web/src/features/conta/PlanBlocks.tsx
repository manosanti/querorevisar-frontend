// v14 "PLANO" blocks: balance hero with tokens and costs, credit packs with the buy bar, and "Seu plano" with the
// Grátis and Premium cards (docs/reference/QueroRevisar v14.dc.html). Credits only show while lookups are on.
import { api } from '@qr/api-client';
import {
  CREDIT_PACKS,
  credTxt,
  DEFAULT_PACK_INDEX,
  discountPct,
  LOOKUP_PRODUCTS,
  money,
  moneyShort,
  PREMIUM_ANNUAL_PRICE_CENTS,
  dateBR,
} from '@qr/core';
import { Button, cn, Icon, TAB_ICONS, toast } from '@qr/ui';
import { useState } from 'react';
import { goToPremiumCheckout } from '../../lib/billing.ts';
import { refreshState } from '../../lib/data/sync.ts';
import { openSheet } from '../../lib/ui-store.ts';

const LAUDO = 6;
const USE = [
  'Uma consulta de dados da placa',
  'Duas consultas de restrições',
  'Dois laudos completos',
  'Cinco laudos completos',
];
const FREE_FEATS = [
  '1 veículo',
  'Todos os alertas de manutenção',
  'Histórico dos últimos 12 meses',
  'Com anúncios fora do painel',
];
const PREMIUM_FEATS = ['Veículos ilimitados', 'Histórico completo e PDF', 'Sem anúncios'];
const LOOKUP_FEATS = ['Cadastro pela placa', '2 créditos de consulta por mês'];
const H2 = 'm-0 font-display text-[22px] font-extrabold [font-stretch:108%] tablet:text-[26px]';

/** v14 canDo(): what the balance pays for, plus how many credits a full report still needs. */
function balanceLine(c: number): string {
  const can =
    c >= 12
      ? `Dá para ${Math.floor(c / LAUDO)} laudos completos.`
      : c >= 6
        ? 'Dá para um laudo completo.'
        : c >= 3
          ? 'Dá para uma consulta de leilão e sinistro.'
          : c >= 2
            ? 'Dá para uma consulta de restrições.'
            : c >= 1
              ? 'Dá para uma consulta de dados da placa.'
              : 'Sem créditos agora. A Tabela FIPE continua grátis.';
  return c < LAUDO ? `${can} Faltam ${LAUDO - c} créditos para um laudo completo.` : can;
}

function Lines() {
  return (
    <svg
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 h-full w-full"
      preserveAspectRatio="none"
      viewBox="0 0 1000 300"
    >
      <path
        d="M640 300 760 0"
        style={{ stroke: 'var(--white)' }}
        strokeOpacity=".07"
        strokeWidth={3}
        strokeDasharray="30 26"
      />
      <path d="M520 300 700 0" style={{ stroke: 'var(--white)' }} strokeOpacity=".05" strokeWidth={2} />
    </svg>
  );
}

export function BalanceHero({ credits, premium }: { credits: number; premium: boolean }) {
  const tokens = Math.max(6, Math.min(credits, 12));
  return (
    <section
      aria-label="Seu saldo"
      className="relative flex flex-wrap items-center gap-9 overflow-hidden rounded-24 bg-band p-6 text-white tablet:px-10 tablet:py-9"
    >
      <Lines />
      <div className="relative flex min-w-0 flex-[1_1_380px] flex-col gap-3.5">
        <span className="text-[15px] font-semibold text-on-band">Seu saldo</span>
        <div className="flex flex-wrap items-center gap-[18px]">
          <span className="font-display text-[44px] leading-none font-extrabold [font-stretch:112%] tablet:text-[64px]">
            {credTxt(credits)}
          </span>
          <span aria-hidden="true" className="flex gap-1.5">
            {Array.from({ length: tokens }, (_, i) => (
              <span
                key={i}
                className={cn(
                  'h-[30px] w-[22px] rounded-[5px] border-2',
                  i < credits ? 'border-accent bg-accent' : 'border-dashed border-on-band-ghost bg-transparent',
                )}
              />
            ))}
          </span>
        </div>
        <p className="m-0 text-[16px] text-pretty text-on-band-2">{balanceLine(credits)}</p>
        {premium ? (
          <p className="m-0 flex items-center gap-1.5 text-[14px] text-mint">
            <Icon paths={['M12 5v14M5 12h14']} size={15} strokeWidth={2.6} />O Premium soma 2 créditos todo mês.
          </p>
        ) : null}
      </div>
      <div className="relative w-full min-w-0 rounded-18 border border-on-band-line bg-on-band-fill px-5 py-[18px] tablet:w-auto tablet:min-w-[280px] tablet:flex-[0_1_360px]">
        <div className="mb-1.5 text-[13px] font-bold text-on-band">Quanto custa cada consulta</div>
        {LOOKUP_PRODUCTS.map(p => (
          <div key={p.id} className="flex justify-between gap-2.5 border-t border-on-band-fill py-2">
            <span>{p.name}</span>
            <span className="font-extrabold text-accent-light">{p.credits ? String(p.credits) : 'Grátis'}</span>
          </div>
        ))}
      </div>
    </section>
  );
}

export function Packs({ credits }: { credits: number }) {
  const [pick, setPick] = useState(DEFAULT_PACK_INDEX);
  const pack = CREDIT_PACKS[pick] ?? CREDIT_PACKS[DEFAULT_PACK_INDEX]!;
  return (
    <section aria-labelledby="packs-title" className="flex flex-col gap-4">
      <div className="flex flex-wrap items-baseline justify-between gap-3">
        <h2 id="packs-title" className={H2}>
          Recarregue seus créditos
        </h2>
        <span className="text-ink-3">Quanto maior o pacote, menor o preço por crédito</span>
      </div>
      <div className="grid grid-cols-2 items-end gap-3.5 tablet:grid-cols-[repeat(auto-fit,minmax(220px,1fr))]">
        {CREDIT_PACKS.map((p, i) => {
          const on = i === pick;
          const hot = !!p.tag;
          const save = discountPct(p);
          return (
            <button
              key={p.id}
              type="button"
              aria-pressed={on}
              aria-label={`${credTxt(p.credits)} por ${money(p.priceCents)}`}
              onClick={() => setPick(i)}
              className={cn(
                'relative flex flex-col gap-2.5 rounded-20 text-left',
                hot ? 'bg-band px-[22px] pt-[22px] pb-6 text-white shadow-pack-hot' : 'bg-white p-5 text-ink',
                on
                  ? hot
                    ? 'border-[3px] border-accent'
                    : 'border-2 border-primary'
                  : hot
                    ? 'border-[3px] border-band'
                    : 'border border-line',
              )}
            >
              {p.tag ? (
                <span className="self-start rounded-6 bg-accent px-2.5 py-1 text-[12px] font-extrabold tracking-[.05em] text-accent-ink uppercase">
                  {p.tag}
                </span>
              ) : null}
              <span className="flex items-baseline gap-2">
                <span className="font-display text-[46px] leading-none font-extrabold [font-stretch:112%]">
                  {p.credits}
                </span>
                <span className="font-bold">{p.credits === 1 ? 'crédito' : 'créditos'}</span>
              </span>
              <span className={cn('text-[14px]', hot ? 'text-on-band' : 'text-ink-3')}>{USE[i] ?? ''}</span>
              <span
                className={cn(
                  'flex flex-wrap items-baseline justify-between gap-2 border-t pt-3',
                  hot ? 'border-on-band-line' : 'border-line-soft',
                )}
              >
                <span className="font-display text-[24px] font-extrabold">{money(p.priceCents)}</span>
                <span className={cn('text-[13px]', hot ? 'text-on-band' : 'text-ink-3')}>
                  {money(Math.round(p.priceCents / p.credits))} cada
                </span>
              </span>
              {save > 0 ? (
                <span
                  className={cn(
                    'self-start rounded-20 px-2.5 py-[3px] text-[12.5px] font-extrabold',
                    hot ? 'bg-mint text-band' : 'bg-success-bg text-success',
                  )}
                >
                  Economize {save}%
                </span>
              ) : null}
            </button>
          );
        })}
      </div>
      <div className="flex flex-wrap items-center gap-[18px] rounded-18 border border-line bg-white py-4 pr-[18px] pl-6">
        <span className="min-w-0 flex-[1_1_300px]">
          <span className="block text-[16px] font-extrabold">
            {credTxt(pack.credits)} por {money(pack.priceCents)}
          </span>
          <span className="block text-[13.5px] text-ink-3">
            Seu saldo fica em {credits + pack.credits} créditos · pagamento pelo Mercado Pago
          </span>
        </span>
        <Button
          variant="accent"
          size="xl"
          className="w-full gap-2 tablet:w-auto"
          onClick={() => openSheet({ type: 'credits', pack: pick })}
        >
          Pagar {money(pack.priceCents)} com Pix
          <Icon paths={TAB_ICONS.chevronRight} size={17} strokeWidth={2.6} />
        </Button>
      </div>
    </section>
  );
}

function Check({ className }: { className: string }) {
  return <Icon paths={TAB_ICONS.check} size={16} strokeWidth={2.6} className={className} />;
}

export function PlanSection({
  isFree,
  lookupsOn,
  premiumUntil,
}: {
  isFree: boolean;
  lookupsOn: boolean;
  premiumUntil: string | null;
}) {
  const nextCharge = premiumUntil
    ? new Date(premiumUntil).toLocaleDateString('pt-BR', { day: 'numeric', month: 'long' })
    : null;
  const yours = (dark: boolean) => (
    <span
      className={cn(
        'rounded-20 px-2.5 py-[3px] text-[12px] font-extrabold',
        dark ? 'bg-mint text-band' : 'bg-primary-tint text-primary',
      )}
    >
      Seu plano
    </span>
  );
  const cancel = async () => {
    try {
      const res = await api.cancelPremium();
      await refreshState();
      toast(
        res.premiumUntil
          ? `Assinatura cancelada. O Premium continua até ${dateBR(res.premiumUntil.slice(0, 10))}.`
          : 'Assinatura cancelada.',
      );
    } catch {
      toast('Não foi possível cancelar agora. Tente de novo.', 'err');
    }
  };
  return (
    <section aria-labelledby="plan-title" className="flex flex-col gap-4">
      <h2 id="plan-title" className={H2}>
        Seu plano
      </h2>
      <div className="flex flex-wrap items-stretch gap-3.5">
        <div className="flex min-w-0 flex-[1_1_300px] flex-col gap-3 rounded-20 border border-line bg-white p-6">
          <span className="flex items-center gap-2.5">
            <span className="font-bold text-ink-3">Grátis</span>
            {isFree ? yours(false) : null}
          </span>
          <span className="font-display text-[34px] font-extrabold">R$ 0</span>
          {FREE_FEATS.map(f => (
            <span key={f} className="flex items-center gap-2.5">
              <Check className="shrink-0 text-subtle" />
              {f}
            </span>
          ))}
        </div>
        <div className="flex min-w-0 flex-[1.4_1_380px] flex-wrap gap-6 rounded-20 bg-band px-7 py-6 text-white">
          <div className="flex min-w-0 flex-[1_1_220px] flex-col gap-3">
            <span className="flex items-center gap-2.5">
              <span className="font-bold text-on-band">Premium</span>
              {!isFree ? yours(true) : null}
            </span>
            <span className="font-display text-[34px] font-extrabold">
              R$ 14,90<span className="font-sans text-[15px] font-medium text-on-band">/mês</span>
            </span>
            {[...PREMIUM_FEATS, ...(lookupsOn ? LOOKUP_FEATS : [])].map(f => (
              <span key={f} className="flex items-center gap-2.5">
                <Check className="shrink-0 text-accent" />
                {f}
              </span>
            ))}
            {isFree ? (
              <div className="mt-2 flex flex-col gap-2">
                <Button variant="accent" block onClick={() => void goToPremiumCheckout()}>
                  Assinar Premium
                </Button>
                <Button
                  variant="light"
                  size="md"
                  block
                  className="text-[14px] font-medium"
                  onClick={() => void goToPremiumCheckout('annual')}
                >
                  {`Assinar por ${moneyShort(PREMIUM_ANNUAL_PRICE_CENTS)}/ano · ${money(Math.round(PREMIUM_ANNUAL_PRICE_CENTS / 12))} por mês`}
                </Button>
              </div>
            ) : (
              <Button
                variant="light"
                size="md"
                className="mt-2 self-start text-[14px] font-medium"
                onClick={() => void cancel()}
              >
                Seu plano atual · voltar ao grátis
              </Button>
            )}
          </div>
          {lookupsOn ? (
            <div className="min-w-0 flex-[1_1_200px] self-center rounded-16 border border-accent-line bg-accent-fill p-[18px]">
              <div className="font-display text-[30px] font-extrabold text-accent-light">R$ 9,80</div>
              <div className="text-[14px] text-pretty text-on-band-2">
                é quanto valem, no preço avulso, os 2 créditos que o Premium te dá todo mês.
              </div>
              {!isFree && nextCharge ? (
                <div className="mt-2.5 text-[13px] text-on-band">Próxima cobrança em {nextCharge} · Mercado Pago</div>
              ) : null}
            </div>
          ) : null}
        </div>
      </div>
    </section>
  );
}
