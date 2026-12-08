// "Próximas paradas na estrada" (v14): horizontal road from 768px, vertical road on phones (docs/screens.md#painel).
import { fmtInt } from '@qr/core';
import { cn, VehicleImage } from '@qr/ui';
import { useNavigate } from '@tanstack/react-router';
import { Fragment } from 'react';
import { CARD } from '../../components/Page.tsx';
import { useBreakpoint } from '../../components/use-breakpoint.ts';
import type { AppModel } from '../../lib/model.ts';
import { overTimeLabel, roadStops, type RoadStop } from '../../lib/overview.ts';
import { useUi } from '../../lib/ui-store.ts';

const DASH_X = 'repeating-linear-gradient(90deg, var(--road-line) 0 28px, transparent 28px 52px)';
const DASH_Y = 'repeating-linear-gradient(180deg, var(--road-line) 0 22px, transparent 22px 40px)';

function StopText({ s }: { s: RoadStop }) {
  return (
    <>
      <span className={cn('text-[12.5px] font-extrabold tabular-nums', s.warn ? 'text-warn-fg' : 'text-primary')}>
        {fmtInt(s.km)} km
      </span>
      <span className="text-[13.5px] font-semibold text-ink">{s.label}</span>
    </>
  );
}

export function Road({ m }: { m: AppModel }) {
  const navigate = useNavigate();
  const phone = useBreakpoint() === 'mobile';
  const { stops, carPct } = roadStops(m.rows, m.estKm);
  const over = overTimeLabel(m.rows);
  const moto = m.vehicle?.type === 'moto';
  const open = (itemId: string) => void navigate({ to: '/itens/$itemId', params: { itemId } });
  const car = <VehicleImage type={moto ? 'moto' : 'car'} size={phone ? 34 : 44} />;

  return (
    <section
      aria-labelledby="road-title"
      className={cn(CARD, 'flex flex-col gap-3.5 rounded-24 tablet:px-[26px] tablet:pt-[22px] tablet:pb-[26px]')}
    >
      <div className="flex flex-wrap items-baseline justify-between gap-3">
        <h2
          id="road-title"
          className="m-0 font-display text-[20px] font-extrabold [font-stretch:108%] tablet:text-[22px]"
        >
          Próximas paradas na estrada
        </h2>
        {over ? (
          <button
            type="button"
            onClick={() => {
              useUi.setState({ itensFilter: 'atencao', itensQuery: '', openCats: {} });
              void navigate({ to: '/itens' });
            }}
            className="rounded-20 border-0 bg-over-bg px-3 py-1 text-[13.5px] font-bold text-over-label"
          >
            {over}
          </button>
        ) : null}
      </div>

      {phone ? (
        <ol className="relative m-0 flex list-none flex-col p-0 pl-[60px]">
          <span aria-hidden="true" className="absolute top-0 bottom-0 left-0 w-11 overflow-hidden rounded-10 bg-road">
            <span className="absolute top-0 bottom-0 left-5 w-1" style={{ background: DASH_Y }} />
          </span>
          <li className="relative flex min-h-14 items-center">
            <span
              aria-hidden="true"
              className="absolute left-[-60px] flex h-11 w-11 items-center justify-center overflow-hidden rounded-full border-[3px] border-primary bg-white shadow-road-car"
            >
              {car}
            </span>
            <span className="text-[13px] font-extrabold text-primary">Você · {fmtInt(m.estKm)}</span>
          </li>
          {stops.map(s => (
            <li key={s.km} className="relative flex min-h-14 items-center">
              <span
                aria-hidden="true"
                className={cn(
                  'absolute left-[-50px] h-6 w-6 rounded-full border-[3px] border-white shadow-road-dot',
                  s.warn ? 'bg-accent' : 'bg-gauge-ok',
                )}
              />
              <button
                type="button"
                onClick={() => open(s.itemIds[0]!)}
                className="flex flex-col items-start gap-0.5 border-0 bg-transparent p-0 text-left"
              >
                <StopText s={s} />
              </button>
            </li>
          ))}
        </ol>
      ) : (
        <div className="relative h-[196px]">
          <div className="absolute inset-x-0 top-[76px] h-11 overflow-hidden rounded-10 bg-road">
            <div className="absolute inset-x-0 top-5 h-1" style={{ background: DASH_X }} />
          </div>
          <div className="absolute top-[76px] left-0 h-11 rounded-l-10 bg-road-done" style={{ width: `${carPct}%` }} />
          {stops.map(s => (
            <Fragment key={s.km}>
              <button
                type="button"
                onClick={() => open(s.itemIds[0]!)}
                className="absolute flex flex-col gap-0.5 border-0 bg-transparent p-0 whitespace-nowrap"
                style={{
                  left: `${s.leftPct}%`,
                  top: s.top ? 6 : 134,
                  transform: `translateX(${s.alignEnd ? '-100%' : '-50%'})`,
                  alignItems: s.alignEnd ? 'flex-end' : 'center',
                }}
              >
                <StopText s={s} />
              </button>
              <span
                aria-hidden="true"
                className={cn(
                  'absolute top-[86px] -ml-3 h-6 w-6 rounded-full border-[3px] border-white shadow-road-dot',
                  s.warn ? 'bg-accent' : 'bg-gauge-ok',
                )}
                style={{ left: `${s.leftPct}%` }}
              />
            </Fragment>
          ))}
          <span
            aria-hidden="true"
            className="absolute top-[70px] -ml-7 flex h-14 w-14 items-center justify-center overflow-hidden rounded-full border-[3px] border-primary bg-white shadow-road-car"
            style={{ left: `${carPct}%` }}
          >
            {car}
          </span>
          <span
            className="absolute top-[136px] -translate-x-1/2 text-[12.5px] font-extrabold whitespace-nowrap text-primary"
            style={{ left: `${carPct}%` }}
          >
            Você · {fmtInt(m.estKm)}
          </span>
        </div>
      )}
    </section>
  );
}
