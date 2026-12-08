// Visão geral (v14, docs/screens.md#painel): setup banner, hero with odometer and health gauge, road of next
// stops, attention / spend / FIPE + tip cards and the plate lookup banner. Phones get the same blocks in one
// column and the sticky "Registrar troca" button above the tabs.
import { Button, PlusIcon } from '@qr/ui';
import { useNavigate } from '@tanstack/react-router';
import { CARD, Page } from '../../components/Page.tsx';
import { useBreakpoint } from '../../components/use-breakpoint.ts';
import { useAppModel, useNow } from '../../lib/model.ts';
import { openSheet } from '../../lib/ui-store.ts';
import { CarHero } from './CarHero.tsx';
import { AttentionCard, FipeCard, LookupBanner, SetupBanner, SpendCard, TipCard } from './OverviewCards.tsx';
import { Road } from './Road.tsx';
import { useCountUp } from './use-painel-effects.ts';

export function Painel() {
  const m = useAppModel();
  const navigate = useNavigate();
  const phone = useBreakpoint() === 'mobile';
  const now = useNow();
  const km = useCountUp(m.estKm, 0);
  const year = new Date(now).getFullYear();

  return (
    <>
      <Page className={phone ? 'pb-28' : undefined}>
        {m.isAnonymous && m.vehicleRecords.length > 0 ? (
          <div className={`${CARD} flex flex-wrap items-center gap-3`}>
            <div className="min-w-0 flex-[1_1_220px]">
              <div className="text-[15px] font-semibold">Salve seus registros</div>
              <div className="text-[13.5px] text-muted">
                Crie uma conta para não perder o histórico e receber os alertas.
              </div>
            </div>
            <Button size="sm" onClick={() => void navigate({ to: '/entrar', search: { mode: 'signup' } })}>
              Criar conta
            </Button>
          </div>
        ) : null}
        <SetupBanner m={m} />
        <CarHero m={m} km={km} now={now} />
        <Road m={m} />
        <div className="grid grid-cols-[repeat(auto-fit,minmax(min(300px,100%),1fr))] items-start gap-[18px]">
          <AttentionCard m={m} />
          <SpendCard m={m} year={year} />
          <div className="flex flex-col gap-[18px]">
            <FipeCard m={m} />
            <TipCard m={m} />
          </div>
        </div>
        {m.lookupsOn ? <LookupBanner m={m} /> : null}
      </Page>
      {phone ? (
        <div className="sticky bottom-[74px] z-[5] bg-linear-to-b from-page/0 to-page to-30% px-4 pb-3">
          <Button block icon={<PlusIcon />} onClick={() => openSheet({ type: 'register' })}>
            Registrar troca
          </Button>
        </div>
      ) : null}
    </>
  );
}
