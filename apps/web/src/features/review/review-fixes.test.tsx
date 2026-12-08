// Regression tests for the final review of the v14 redesign (LGPD, free-plan history, login, double save, focus).
import type { SyncResponse } from '@qr/api-client';
import { act, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeAll, describe, expect, it } from 'vitest';
import { env } from '../../env.ts';
import { localRecords, renderAt, resetDemo, setupDemoApp, setWidth } from '../../test/demo-app.tsx';

beforeAll(setupDemoApp);
afterEach(() => setWidth(1024));

describe('final review fixes', () => {
  it('the plate typed in the overview banner reaches Consultas without going into the URL', async () => {
    resetDemo();
    const router = await renderAt('/');
    const banner = await screen.findByRole('region', { name: 'Consultar placa' }, { timeout: 20000 });
    await userEvent.type(within(banner).getByRole('textbox', { name: 'Placa' }), 'abc1d23');
    await act(async () => {
      await userEvent.click(within(banner).getByRole('button', { name: 'Consultar' }));
    });
    expect(await screen.findByRole('textbox', { name: 'Placa do veículo' }, { timeout: 10000 })).toHaveValue('ABC1D23');
    expect(router.state.location.href).not.toMatch(/ABC1D23/i);
  });

  it('the item dialog keeps the free plan to the last 12 months', async () => {
    resetDemo(); // Correia dentada (m21) was changed 1300 days ago
    setWidth(1440);
    await renderAt('/itens/m21');
    const dialog = await screen.findByRole('dialog', { name: 'Correia dentada' }, { timeout: 20000 });
    expect(within(dialog).queryByText(/^10\.000 km ·/)).not.toBeInTheDocument();
    expect(
      within(dialog).getByText('O plano grátis mostra os últimos 12 meses. O histórico completo está no Premium.'),
    ).toBeInTheDocument();

    resetDemo(s => {
      s.me.plan = 'premium';
    });
    await renderAt('/itens/m21');
    const premium = await screen.findByRole('dialog', { name: 'Correia dentada' }, { timeout: 20000 });
    expect(within(premium).getByText(/^10\.000 km ·/)).toBeInTheDocument();
  });

  it('creating an account still offers Google next to the e-mail form', async () => {
    (env as { googleLogin: boolean }).googleLogin = true;
    resetDemo((s: SyncResponse) => {
      s.me.isAnonymous = true;
      s.me.name = null;
      s.me.email = null;
    });
    await renderAt('/entrar?mode=signup');
    await screen.findByRole('heading', { name: 'Criar conta' }, { timeout: 20000 });
    expect(screen.getByRole('textbox', { name: 'Nome' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Continuar com Google/ })).toBeInTheDocument();
  });

  it('a double tap on "Salvar 2 trocas" saves each item once', async () => {
    resetDemo();
    setWidth(1440);
    await renderAt('/');
    await screen.findByText('Saúde do carro', {}, { timeout: 20000 });
    const before = localRecords().length;
    await act(async () => {
      await userEvent.click(within(screen.getByRole('banner')).getByRole('button', { name: 'Registrar troca' }));
    });
    const dialog = await screen.findByRole('dialog', { name: 'Registrar troca' }, { timeout: 10000 });
    await userEvent.click(within(dialog).getByRole('button', { name: 'Óleo do motor', pressed: false }));
    await userEvent.click(within(dialog).getByRole('button', { name: 'Filtro de óleo', pressed: false }));
    await userEvent.type(within(dialog).getByRole('textbox', { name: 'Km quando trocou' }), '49000');
    const save = within(dialog).getByRole('button', { name: 'Salvar 2 trocas' });
    await act(async () => {
      save.click();
      save.click();
    });
    expect(await screen.findByText('2 trocas registradas')).toBeInTheDocument();
    expect(localRecords().length - before).toBe(2);
  });

  it('Manutenção rows show a focus ring for keyboard users', async () => {
    resetDemo();
    setWidth(1440);
    await renderAt('/itens');
    const table = await screen.findByRole('table', { name: 'Itens do veículo' }, { timeout: 20000 });
    const row = within(table).getByRole('row', { name: /Correia dentada/ });
    expect(row.className).toMatch(/focus-visible:outline/);
  });
});
