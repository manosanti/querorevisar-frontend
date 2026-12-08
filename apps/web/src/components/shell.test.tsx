// v14 shell: grouped sidebar, top bar and the plan/lookup variants (docs/screens.md#shell).
import { screen, within } from '@testing-library/react';
import { afterEach, beforeAll, describe, expect, it } from 'vitest';
import { renderAt, resetDemo, setupDemoApp, setWidth } from '../test/demo-app.tsx';

beforeAll(setupDemoApp);
afterEach(() => setWidth(1024));

const nav = () => screen.findByRole('navigation', { name: 'Navegação principal' }, { timeout: 20000 });

describe('v14 shell on desktop', () => {
  it('groups the sidebar and counts the items that need attention', async () => {
    resetDemo(s => {
      s.me.plan = 'premium';
      s.me.credits = 3;
    });
    setWidth(1440);
    await renderAt('/');
    const side = await nav();
    // The shell renders around the skeleton first; wait for the synced account.
    expect(await screen.findByText('Premium · 3 créditos', {}, { timeout: 20000 })).toBeInTheDocument();
    for (const label of ['Meu carro', 'Antes de comprar', 'Conta']) {
      expect(within(side).getByText(label)).toBeInTheDocument();
    }
    expect(within(side).getByRole('link', { name: /^Manutenção \d+$/ })).toBeInTheDocument();
    expect(within(side).getByRole('link', { name: 'Consultar placa' })).toBeInTheDocument();
    expect(within(side).getByRole('link', { name: 'Plano e créditos' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 1, name: 'Visão geral' })).toBeInTheDocument();
    expect(within(screen.getByRole('banner')).getByRole('button', { name: 'Registrar troca' })).toBeInTheDocument();
    // Owner decision 08/12: on very wide screens the content stops at 1400px, centered like the header.
    expect(screen.getByRole('main')).toHaveClass('max-w-[1400px]', 'mx-auto');
  });

  it('hides plate lookups and names the account item "Conta" while lookups are off', async () => {
    resetDemo(s => {
      s.me.flags.vehicleLookups = false;
    });
    setWidth(1440);
    await renderAt('/');
    const side = await nav();
    await screen.findByText('Precisa de atenção', {}, { timeout: 20000 });
    expect(within(side).getByRole('link', { name: 'Conta' })).toBeInTheDocument();
    expect(screen.queryByText('Consultar placa')).not.toBeInTheDocument();
    expect(screen.queryByText('Antes de comprar')).not.toBeInTheDocument();
  });

  it('shows "Conta" and no sign-out for an anonymous user', async () => {
    resetDemo(s => {
      s.me.isAnonymous = true;
      s.me.name = null;
      s.me.email = null;
    });
    setWidth(1440);
    await renderAt('/');
    await nav();
    await screen.findByText('Precisa de atenção', {}, { timeout: 20000 });
    expect(screen.queryByRole('button', { name: 'Sair' })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: /^Conta/ })).toBeInTheDocument();
  });
});

describe('v14 shell on a phone', () => {
  it('has four bottom tabs with the v14 names', async () => {
    resetDemo();
    setWidth(390);
    await renderAt('/historico');
    const tabs = await nav();
    await screen.findByText('Óleo do motor', {}, { timeout: 20000 });
    const names = within(tabs)
      .getAllByRole('link')
      .map(a => a.textContent?.replace(/\s*\d+$/, ''));
    expect(names).toEqual(['Visão geral', 'Manutenção', 'Histórico', 'Conta']);
    expect(screen.getByRole('heading', { level: 1, name: 'Histórico' })).toBeInTheDocument();
  });
});
