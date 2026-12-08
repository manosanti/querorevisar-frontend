// v14 hero of the overview: vehicle picture, name, Mercosul plate, odometer, "Está certo" / "Corrigir km"
// and the "Saúde do carro" gauge (docs/reference/QueroRevisar v14.dc.html, section "Seu carro").
import { fmtInt } from '@qr/core';
import { Button, cn, VehicleImage } from '@qr/ui';
import { useNavigate } from '@tanstack/react-router';
import { useBreakpoint } from '../../components/use-breakpoint.ts';
import { confirmKm } from '../../lib/actions.ts';
import type { AppModel } from '../../lib/model.ts';
import { gauge, healthCounts, odometerDigits, trackedRows, type HealthKey } from '../../lib/overview.ts';
import { openSheet, useUi, type ItensFilter } from '../../lib/ui-store.ts';

const ARC = 'M20 112 A90 90 0 0 1 200 112';
const GAUGE_COLOR: Record<HealthKey, string> = {
  ok: 'var(--gauge-ok)',
  warn: 'var(--accent)',
  over: 'var(--gauge-over)',
  none: 'var(--gauge-none)',
};
const LEGEND: Array<[HealthKey, string, ItensFilter]> = [
  ['ok', 'Em dia', 'ok'],
  ['warn', 'Atenção', 'atencao'],
  ['over', 'Vencido', 'atencao'],
  ['none', 'Sem registro', 'none'],
];

const sameDay = (iso: string, now: number) => new Date(iso).toDateString() === new Date(now).toDateString();

function HealthGauge({ m, moto }: { m: AppModel; moto: boolean }) {
  const navigate = useNavigate();
  const c = healthCounts(trackedRows(m.rows));
  const g = gauge(c);
  const label = `${c.ok} de ${c.total} itens em dia`;
  return (
    <div className="relative flex w-full min-w-0 flex-col gap-1 rounded-20 border border-on-band-line bg-on-band-fill px-[22px] py-5 tablet:ml-auto tablet:w-auto tablet:min-w-[300px] tablet:flex-[0_1_380px]">
      <span className="text-[13.5px] font-semibold text-on-band">{moto ? 'Saúde da moto' : 'Saúde do carro'}</span>
      <svg viewBox="0 0 220 124" className="mx-auto mt-1 h-[135px] w-[240px] max-w-full" role="img" aria-label={label}>
        <path d={ARC} fill="none" style={{ stroke: 'var(--on-band-fill)' }} strokeWidth={16} />
        {g.arcs.map(a => (
          <path
            key={a.key}
            d={ARC}
            fill="none"
            style={{ stroke: GAUGE_COLOR[a.key] }}
            strokeWidth={16}
            strokeDasharray={a.dash}
            strokeDashoffset={a.offset}
          />
        ))}
        <g transform={`rotate(${g.needleDeg.toFixed(1)} 110 112)`}>
          <path d="M110 112 L106 108 L110 40 L114 108 Z" style={{ fill: 'var(--white)' }} />
        </g>
        <circle cx={110} cy={112} r={9} style={{ fill: 'var(--band)', stroke: 'var(--white)' }} strokeWidth={3} />
      </svg>
      <div className="text-center" aria-hidden="true">
        <span className="font-display text-[28px] font-extrabold">
          {c.ok} de {c.total}
        </span>
        <span className="text-on-band"> itens em dia</span>
      </div>
      <div className="mt-2 grid grid-cols-2 gap-x-2.5 gap-y-0.5">
        {LEGEND.map(([key, text, filter]) => (
          <button
            key={key}
            type="button"
            onClick={() => {
              useUi.setState({ itensFilter: filter, itensQuery: '', openCats: {} });
              void navigate({ to: '/itens' });
            }}
            className="flex h-8 items-center gap-2 rounded-8 border-0 bg-transparent px-1.5 text-left text-[13.5px] text-white hover:bg-on-band-fill"
          >
            <span aria-hidden="true" className="h-2.5 w-2.5 rounded-[3px]" style={{ background: GAUGE_COLOR[key] }} />
            <span className="flex-1 text-on-band-2">{text}</span>
            <b>{c[key]}</b>
          </button>
        ))}
      </div>
    </div>
  );
}

export function CarHero({ m, km, now }: { m: AppModel; km: number; now: number }) {
  const v = m.vehicle!;
  const moto = v.type === 'moto';
  const phone = useBreakpoint() === 'mobile';
  const confirmed = sameDay(v.kmAt, now);
  const kmText = confirmed ? 'Km confirmada hoje' : m.kmLabel === 'Km estimada' ? 'Km estimada hoje' : 'Km atual';
  const digits = odometerDigits(km);
  return (
    <section
      aria-label={moto ? 'Sua moto' : 'Seu carro'}
      className="relative flex flex-wrap items-center gap-6 overflow-hidden rounded-24 bg-band p-5 text-white tablet:gap-8 tablet:px-9 tablet:py-[30px]"
    >
      <svg
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 h-full w-full"
        preserveAspectRatio="none"
        viewBox="0 0 1000 340"
      >
        <path
          d="M470 340 640 0"
          style={{ stroke: 'var(--white)' }}
          strokeOpacity=".07"
          strokeWidth={3}
          strokeDasharray="30 26"
        />
        <path d="M330 340 560 0" style={{ stroke: 'var(--white)' }} strokeOpacity=".05" strokeWidth={2} />
      </svg>
      <div className="relative flex min-w-0 flex-[1_1_440px] flex-col gap-[18px]">
        <div className="flex items-center gap-4">
          <span className="flex h-[70px] w-[88px] flex-none items-center justify-center overflow-hidden rounded-20 bg-white shadow-hero-media tablet:h-[104px] tablet:w-[132px] tablet:rounded-24">
            <VehicleImage type={moto ? 'moto' : 'car'} size={phone ? 64 : 100} />
          </span>
          <div className="flex min-w-0 flex-col gap-2">
            <div className="font-display text-[24px] leading-[1.05] font-extrabold tracking-[-0.01em] text-balance [font-stretch:112%] tablet:text-[34px]">
              {v.brand} {v.model} {v.year}
            </div>
            {v.plate ? (
              <span
                aria-label={`Placa ${v.plate}`}
                className="flex flex-col self-start overflow-hidden rounded-6 border-2 border-plate-ink bg-white"
              >
                <span className="h-[7px] bg-plate-blue" />
                <span className="px-2.5 pt-px pb-0.5 font-display text-[20px] font-extrabold tracking-[.1em] text-plate-ink [font-stretch:75%]">
                  {v.plate}
                </span>
              </span>
            ) : null}
          </div>
        </div>
        <div className="flex flex-col gap-2">
          <span className="text-[13.5px] font-semibold text-on-band">
            {kmText} · média de {fmtInt(v.kmPerMonth)} km/mês
          </span>
          <div className="flex flex-wrap items-center gap-3.5">
            <span
              role="img"
              aria-label={`${fmtInt(m.estKm)} km`}
              className="flex gap-1 rounded-12 bg-band-deep p-1.5 shadow-odometer"
            >
              {digits.map((d, i) => (
                <span
                  key={i}
                  className={cn(
                    'flex h-11 w-[30px] items-center justify-center rounded-6 font-display text-[28px] font-extrabold [font-stretch:75%] tablet:h-[54px] tablet:w-[38px] tablet:text-[36px]',
                    i === digits.length - 1 ? 'bg-track text-band' : 'bg-band-digit text-white',
                  )}
                >
                  {d}
                </span>
              ))}
            </span>
            <span className="font-display text-[20px] font-extrabold text-on-band">km</span>
          </div>
          <div className="mt-1.5 flex flex-wrap gap-2.5">
            <Button
              variant="accent"
              size="md"
              disabled={confirmed}
              className="disabled:cursor-default disabled:opacity-100"
              onClick={() => void confirmKm(v)}
            >
              {confirmed ? 'Confirmada ✓' : 'Está certo'}
            </Button>
            <Button variant="light" size="md" onClick={() => openSheet({ type: 'km' })}>
              Corrigir km
            </Button>
          </div>
        </div>
      </div>
      <HealthGauge m={m} moto={moto} />
    </section>
  );
}
