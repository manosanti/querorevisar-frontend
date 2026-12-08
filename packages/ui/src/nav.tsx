// App navigation (docs/screens.md#shell): bottom tabs (<768), 88px rail (768–1099) and the v14 248px grouped sidebar (>=1100).
import type { MouseEvent, ReactNode } from 'react';
import { cn } from './cn.ts';
import { Icon, TAB_ICONS } from './icons.tsx';

export interface NavItem {
  key: string;
  label: string;
  icon: readonly string[];
  active: boolean;
  href: string;
  onSelect: () => void;
  /** Red counter next to the label (items that need attention). */
  count?: number;
}

export interface NavGroup {
  label: string;
  items: NavItem[];
}

function navClick(onSelect: () => void) {
  return (e: MouseEvent<HTMLAnchorElement>) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
    e.preventDefault();
    onSelect();
  };
}

function CountBadge({ n, className }: { n: number; className?: string | undefined }) {
  return (
    <span
      className={cn(
        'flex h-5 min-w-5 items-center justify-center rounded-10 bg-over-bg px-1.5 text-[12px] font-bold text-over-fg tabular-nums',
        className,
      )}
    >
      {n}
    </span>
  );
}

export function BottomTabs({ items }: { items: NavItem[] }) {
  return (
    <nav
      aria-label="Navegação principal"
      className="sticky bottom-0 z-10 grid h-[74px] shrink-0 border-t border-line bg-white pt-2"
      style={{ gridTemplateColumns: `repeat(${items.length}, minmax(0, 1fr))` }}
    >
      {items.map(t => (
        <a
          key={t.key}
          href={t.href}
          onClick={navClick(t.onSelect)}
          aria-current={t.active ? 'page' : undefined}
          className={cn(
            'relative flex flex-col items-center gap-1 text-[12px] font-semibold no-underline transition-transform active:scale-96 hover:no-underline',
            t.active ? 'text-primary hover:text-primary' : 'text-subtle hover:text-subtle',
          )}
        >
          <Icon paths={t.icon} size={22} strokeWidth={1.9} />
          {t.label}
          {t.count ? ' ' : null}
          {t.count ? <CountBadge n={t.count} className="absolute top-[-4px] left-[calc(50%+6px)]" /> : null}
        </a>
      ))}
    </nav>
  );
}

interface SideNavProps {
  variant: 'full' | 'rail';
  groups: NavGroup[];
  logoSrc: string;
  iconSrc: string;
  /** Footer: avatar, name and plan; `onLogout` adds the "Sair" button (omit for anonymous use). */
  user: { letter: string; name: string; sub: string; onSelect: () => void; onLogout?: (() => void) | undefined };
}

export function SideNav({ variant, groups, logoSrc, iconSrc, user }: SideNavProps) {
  const full = variant === 'full';
  return (
    <aside
      className={cn(
        'sticky top-0 z-10 flex h-screen shrink-0 flex-col border-r border-line bg-white',
        full ? 'w-[248px] gap-[18px] px-3 pt-[18px] pb-3' : 'w-[88px] gap-5 px-2.5 py-[22px]',
      )}
    >
      {full ? (
        <img src={logoSrc} alt="QueroRevisar" className="mx-2 mt-0.5 h-[30px] w-auto self-start" />
      ) : (
        <img src={iconSrc} alt="QueroRevisar" className="h-11 w-11 self-center object-contain" />
      )}
      <nav
        aria-label="Navegação principal"
        className={cn('flex flex-col overflow-y-auto', full ? 'gap-3.5' : 'gap-1.5')}
      >
        {groups.map(g => (
          <div key={g.label} className={cn('flex flex-col', full ? 'gap-0.5' : 'gap-1.5')}>
            {full ? <div className="px-3 pb-1 text-[12.5px] text-muted">{g.label}</div> : null}
            {g.items.map(t => (
              <a
                key={t.key}
                href={t.href}
                onClick={navClick(t.onSelect)}
                aria-current={t.active ? 'page' : undefined}
                className={cn(
                  'no-underline transition-colors duration-150 hover:no-underline',
                  t.active
                    ? 'bg-primary-tint text-primary hover:text-primary'
                    : 'bg-transparent text-ink hover:bg-page hover:text-ink',
                  full
                    ? 'flex h-10 items-center gap-2.5 rounded-10 px-3 text-left text-[14.5px] font-semibold'
                    : 'relative flex flex-col items-center gap-1 rounded-12 py-[9px] text-center text-[11.5px] font-semibold',
                )}
              >
                <Icon paths={t.icon} size={full ? 18 : 20} strokeWidth={1.9} />
                <span className={full ? 'flex-1' : undefined}>{t.label}</span>
                {t.count ? ' ' : null}
                {t.count ? <CountBadge n={t.count} className={full ? undefined : 'absolute top-1 right-2'} /> : null}
              </a>
            ))}
          </div>
        ))}
      </nav>
      {full ? (
        <div className="mt-auto flex items-center gap-1 border-t border-line pt-2.5">
          <button
            type="button"
            onClick={user.onSelect}
            className="flex min-w-0 flex-1 items-center gap-2.5 rounded-10 border-0 bg-transparent px-2 py-1.5 text-left hover:bg-page"
          >
            <Avatar letter={user.letter} size={34} />
            <span className="min-w-0">
              <span className="block truncate text-[14px] font-semibold">{user.name}</span>
              <span className="block truncate text-[12.5px] text-muted">{user.sub}</span>
            </span>
          </button>
          {user.onLogout ? (
            <button
              type="button"
              onClick={user.onLogout}
              aria-label="Sair"
              title="Sair"
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-8 border-0 bg-transparent text-muted hover:bg-page"
            >
              <Icon paths={TAB_ICONS.sair} size={17} />
            </button>
          ) : null}
        </div>
      ) : null}
    </aside>
  );
}

export function Avatar({
  letter,
  size = 36,
  onClick,
  label,
}: {
  letter: string;
  size?: number;
  onClick?: () => void;
  label?: string;
}) {
  const cls = 'flex shrink-0 items-center justify-center rounded-full border-0 bg-primary-tint text-primary';
  const style = { width: size, height: size, fontSize: size >= 52 ? 20 : 14 };
  if (onClick) {
    return (
      <button
        type="button"
        onClick={onClick}
        aria-label={label ?? 'Conta'}
        className={cn(cls, 'font-semibold transition-transform active:scale-96')}
        style={style}
      >
        {letter}
      </button>
    );
  }
  return (
    <span aria-hidden="true" className={cn(cls, 'font-bold')} style={style}>
      {letter}
    </span>
  );
}

/** Wrapper used by the shell for the main column next to the navigation. */
export function MainColumn({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cn('mx-auto flex w-full min-w-0 flex-1 flex-col', className)}>{children}</div>;
}
