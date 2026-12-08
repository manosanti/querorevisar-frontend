// v14 top bar (docs/screens.md#shell). From 768px: sticky 64px header with the page title, the vehicle
// switcher and "Registrar troca". Below 768px: logo, vehicle switcher and avatar, then the page title.
import { Avatar, Button, cn, Icon, PlusIcon, TAB_ICONS, VehicleImage } from '@qr/ui';
import { useNavigate } from '@tanstack/react-router';
import { useEffect, useId, useRef, useState } from 'react';
import { useAppModel } from '../lib/model.ts';
import { addVehicleOrPaywall } from '../lib/navigation.ts';
import { openSheet, useUi } from '../lib/ui-store.ts';
import { useAvatarLetter } from './AppShell.tsx';

/** Header title for a path; the account page is "Plano e créditos" only while lookups are offered. */
export function pageTitle(pathname: string, lookupsOn: boolean): string {
  if (pathname === '/') return 'Visão geral';
  if (pathname.startsWith('/itens')) return 'Manutenção';
  if (pathname.startsWith('/historico')) return 'Histórico';
  if (pathname.startsWith('/consultas')) return 'Consultar placa';
  if (pathname.startsWith('/conta')) return lookupsOn ? 'Plano e créditos' : 'Conta';
  return '';
}

function VehicleSwitcher({ compact }: { compact: boolean }) {
  const m = useAppModel();
  const navigate = useNavigate();
  const setActive = useUi(s => s.setActiveVehicle);
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const menuId = useId();
  const vehicle = m.vehicle;

  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      if (!box.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('pointerdown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('pointerdown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  if (!vehicle) return null;
  const label = compact ? vehicle.model : `${vehicle.model} ${vehicle.year}`;
  return (
    <div ref={box} className="relative min-w-0">
      <button
        type="button"
        aria-haspopup="true"
        aria-expanded={open}
        aria-controls={menuId}
        aria-label={`Veículo: ${vehicle.model} ${vehicle.year}`}
        onClick={() => setOpen(o => !o)}
        className="flex h-10 max-w-full items-center gap-2 rounded-10 border border-line bg-white py-0 pr-3 pl-1.5 text-[14px] font-semibold hover:border-primary"
      >
        <VehicleImage type={vehicle.type === 'moto' ? 'moto' : 'car'} size={30} />
        <span className="truncate">{label}</span>
        <Icon paths={TAB_ICONS.chevronDown} size={14} strokeWidth={2.2} className="shrink-0 text-muted" />
      </button>
      {open ? (
        <div
          id={menuId}
          className="qr-pop absolute top-12 right-0 z-30 flex w-[260px] flex-col gap-0.5 rounded-14 border border-line bg-white p-1.5 shadow-popover"
        >
          {m.vehicles.map(v => {
            const active = v.id === vehicle.id;
            return (
              <button
                key={v.id}
                type="button"
                aria-pressed={active}
                onClick={() => {
                  setOpen(false);
                  if (!active) setActive(v.id);
                }}
                className={cn(
                  'flex h-11 items-center gap-2.5 rounded-10 border-0 px-2 text-left text-[14.5px] font-semibold',
                  active ? 'bg-primary-tint text-primary' : 'bg-transparent text-ink hover:bg-page',
                )}
              >
                <VehicleImage type={v.type === 'moto' ? 'moto' : 'car'} size={30} />
                <span className="min-w-0 flex-1 truncate">
                  {v.model} {v.year}
                </span>
                {active ? <Icon paths={TAB_ICONS.check} size={16} strokeWidth={2.6} /> : null}
              </button>
            );
          })}
          <button
            type="button"
            onClick={() => {
              setOpen(false);
              addVehicleOrPaywall(m, navigate);
            }}
            className="flex h-11 items-center gap-2.5 rounded-10 border-0 bg-transparent px-2 text-left text-[14.5px] font-semibold text-primary hover:bg-page"
          >
            <span className="flex h-[30px] w-[30px] items-center justify-center">
              <PlusIcon size={16} />
            </span>
            Adicionar veículo
          </button>
        </div>
      ) : null}
    </div>
  );
}

export function TopBar({ title, compact, overview }: { title: string; compact: boolean; overview: boolean }) {
  const navigate = useNavigate();
  const letter = useAvatarLetter();

  if (compact) {
    return (
      <header className="flex flex-col gap-1 px-4 pt-3">
        <div className="flex h-11 items-center gap-2.5">
          <img src="/brand/logo-horizontal.webp" alt="QueroRevisar" className="h-[26px] w-auto shrink-0" />
          <div className="flex min-w-0 flex-1 justify-end">
            <VehicleSwitcher compact />
          </div>
          <Avatar letter={letter} onClick={() => void navigate({ to: '/conta' })} label="Conta" />
        </div>
        <h1
          className={cn(
            'm-0 pt-2 font-display text-[24px] font-extrabold tracking-[-0.01em] [font-stretch:108%]',
            overview && 'sr-only',
          )}
        >
          {title}
        </h1>
      </header>
    );
  }

  return (
    <header className="sticky top-0 z-10 h-16 shrink-0 bg-page/92 backdrop-blur-[8px]">
      {/* Same 1400px column as the content (AppShell main). */}
      <div className="mx-auto flex h-full w-full max-w-[1400px] items-center gap-3 px-7">
        <h1 className="m-0 min-w-0 flex-1 truncate text-[17px] font-semibold">{title}</h1>
        <VehicleSwitcher compact={false} />
        <Button size="sm" icon={<PlusIcon size={16} />} onClick={() => openSheet({ type: 'register' })}>
          Registrar troca
        </Button>
      </div>
    </header>
  );
}
