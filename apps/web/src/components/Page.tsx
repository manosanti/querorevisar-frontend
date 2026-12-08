// v14 page body: 28px side padding from 768px (16px on phones), 20px between blocks, entrance animation.
import { cn, Icon, TAB_ICONS } from '@qr/ui';
import type { ReactNode } from 'react';

export function Page({ children, className }: { children: ReactNode; className?: string | undefined }) {
  return (
    <div className={cn('qr-in flex flex-1 flex-col gap-5 px-4 pt-1 pb-10 tablet:px-7', className)}>{children}</div>
  );
}

/** White v14 card: radius 20, border --line, padding 20/22. */
export const CARD = 'rounded-20 border border-line bg-white px-[22px] py-5';

/** "Ver todos ›" style link button of the v14 cards. */
export function MoreButton({ children, onClick }: { children: ReactNode; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="inline-flex items-center gap-0.5 border-0 bg-transparent p-0 text-[13.5px] font-bold text-primary"
    >
      {children}
      <Icon paths={TAB_ICONS.chevronRight} size={15} strokeWidth={2.4} />
    </button>
  );
}
