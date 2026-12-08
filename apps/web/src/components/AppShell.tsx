// v14 shell (docs/screens.md#shell): bottom tabs and a compact top bar (<768), 88px rail (768–1099) and the
// 248px grouped sidebar (>=1100), with the sticky top bar from 768px.
import { BottomTabs, RouteBar, SideNav, TAB_ICONS, type NavGroup, type NavItem } from '@qr/ui';
import { useNavigate, useRouterState } from '@tanstack/react-router';
import type { ReactNode } from 'react';
import { useAuth } from '../lib/auth/store.ts';
import { useAppModel } from '../lib/model.ts';
import { openSheet, useUi, type Tab } from '../lib/ui-store.ts';
import { pageTitle, TopBar } from './TopBar.tsx';
import { useBreakpoint } from './use-breakpoint.ts';

export function tabForPath(pathname: string): Tab | null {
  if (pathname === '/') return 'painel';
  if (pathname.startsWith('/itens')) return 'itens';
  if (pathname.startsWith('/historico')) return 'historico';
  if (pathname.startsWith('/conta')) return 'conta';
  return null;
}

export function AppShell({ children }: { children: ReactNode }) {
  const bp = useBreakpoint();
  const navigate = useNavigate();
  const pathname = useRouterState({ select: s => s.location.pathname });
  const pending = useRouterState({ select: s => s.status === 'pending' });
  const lastTab = useUi(s => s.lastTab);
  const onLookups = pathname.startsWith('/consultas');
  const current = tabForPath(pathname) ?? (onLookups ? null : lastTab);
  const model = useAppModel();
  const session = useAuth(s => s.session);

  const item = (key: Tab | 'consultas', label: string, href: string, count?: number): NavItem => ({
    key,
    label,
    icon: TAB_ICONS[key],
    active: key === 'consultas' ? onLookups : current === key,
    href,
    onSelect: () => void navigate({ to: href }),
    ...(count ? { count } : {}),
  });
  const attention = model.counts.over + model.counts.warn;
  const account = item('conta', model.lookupsOn ? 'Plano e créditos' : 'Conta', '/conta');
  const carItems = [
    item('painel', 'Visão geral', '/'),
    item('itens', 'Manutenção', '/itens', attention),
    item('historico', 'Histórico', '/historico'),
  ];
  const groups: NavGroup[] = [
    { label: 'Meu carro', items: carItems },
    ...(model.lookupsOn
      ? [{ label: 'Antes de comprar', items: [item('consultas', 'Consultar placa', '/consultas')] }]
      : []),
    { label: 'Conta', items: [account] },
  ];

  const name = !model.isAnonymous ? (model.me?.name ?? session?.user.name ?? null) : null;
  const letter = name ? name.charAt(0).toUpperCase() : '?';
  const plan = model.plan === 'free' ? 'Plano Grátis' : 'Premium';
  const title = pageTitle(pathname, model.lookupsOn);

  return (
    <div className="flex min-h-screen bg-page">
      {bp !== 'mobile' ? (
        <SideNav
          variant={bp === 'desktop' ? 'full' : 'rail'}
          groups={groups}
          logoSrc="/brand/logo-horizontal.webp"
          iconSrc="/brand/icone.webp"
          user={{
            letter,
            name: name ?? 'Conta',
            sub: `${plan}${model.lookupsOn ? ` · ${model.creditsLabel}` : ''}`,
            onSelect: () => void navigate({ to: '/conta' }),
            onLogout: model.isAnonymous ? undefined : () => openSheet({ type: 'logout' }),
          }}
        />
      ) : null}
      <div className="flex min-w-0 flex-1 flex-col">
        {pending ? <RouteBar /> : null}
        <TopBar title={title} compact={bp === 'mobile'} overview={pathname === '/'} />
        <main className="mx-auto flex w-full max-w-[1400px] flex-1 flex-col">{children}</main>
        {bp === 'mobile' ? <BottomTabs items={[...carItems, { ...account, label: 'Conta' }]} /> : null}
      </div>
    </div>
  );
}

export function useAvatarLetter(): string {
  const model = useAppModel();
  const session = useAuth(s => s.session);
  const name = !model.isAnonymous ? (model.me?.name ?? session?.user.name ?? null) : null;
  return name ? name.charAt(0).toUpperCase() : '?';
}
