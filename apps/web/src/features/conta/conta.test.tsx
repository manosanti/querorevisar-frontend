// v14 "Plano e créditos" / Conta (docs/reference/QueroRevisar v14.dc.html, "PLANO") and the v14 login.
import type { SyncResponse } from '@qr/api-client';
import { act, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeAll, describe, expect, it } from 'vitest';
import { env } from '../../env.ts';
import { renderAt, resetDemo, setupDemoApp, setWidth } from '../../test/demo-app.tsx';

beforeAll(setupDemoApp);
afterEach(() => setWidth(1024));

describe('Plano e créditos', () => {
  it('shows the balance, the packs and the plans while lookups are on', async () => {
    resetDemo(s => {
      s.me.plan = 'premium';
      s.me.credits = 3;
    });
    await renderAt('/conta');
    const balance = await screen.findByRole('region', { name: 'Seu saldo' }, { timeout: 20000 });
    expect(within(balance).getByText('3 créditos')).toBeInTheDocument();
    expect(within(balance).getByText(/Faltam 3 créditos para um laudo completo\./)).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Recarregue seus créditos' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /^12 créditos/, pressed: true })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /^Pagar R\$\s47,90 com Pix$/ })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Seu plano' })).toBeInTheDocument();
    expect(screen.getByText('R$ 9,80')).toBeInTheDocument();
  });

  it('keeps credits out of the page while lookups are off', async () => {
    resetDemo(s => {
      s.me.flags.vehicleLookups = false;
    });
    await renderAt('/conta');
    await screen.findByText('rafael@email.com · Plano Grátis', {}, { timeout: 20000 });
    expect(screen.queryByRole('region', { name: 'Seu saldo' })).not.toBeInTheDocument();
    expect(screen.queryByText('R$ 9,80')).not.toBeInTheDocument();
    expect(screen.queryByText(/créditos/)).not.toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Seu plano' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Assinar Premium' })).toBeInTheDocument();
  });
});

// env is read-only in the app; the tests flip the Google login flag.
const setGoogle = (on: boolean) => {
  (env as { googleLogin: boolean }).googleLogin = on;
};

// The login page is for anonymous users: a signed-in account is sent back to the overview.
const anonymous = (s: SyncResponse) => {
  s.me.isAnonymous = true;
  s.me.name = null;
  s.me.email = null;
};

describe('Login', () => {
  afterEach(() => {
    setGoogle(true);
  });

  it('opens the e-mail form right away when no social login is on', async () => {
    setGoogle(false);
    resetDemo(anonymous);
    await renderAt('/entrar');
    expect(await screen.findByRole('heading', { name: 'Bem-vindo de volta' }, { timeout: 20000 })).toBeInTheDocument();
    expect(screen.getByRole('textbox', { name: 'E-mail' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Continuar com Apple/ })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Entrar com e-mail' })).not.toBeInTheDocument();
  });

  it('with Google on, "Entrar com e-mail" opens the form', async () => {
    setGoogle(true);
    resetDemo(anonymous);
    await renderAt('/entrar');
    await screen.findByRole('heading', { name: 'Bem-vindo de volta' }, { timeout: 20000 });
    expect(screen.getByRole('button', { name: /Continuar com Google/ })).toBeInTheDocument();
    expect(screen.queryByRole('textbox', { name: 'E-mail' })).not.toBeInTheDocument();
    await act(async () => {
      await userEvent.click(screen.getByRole('button', { name: 'Entrar com e-mail' }));
    });
    expect(screen.getByRole('textbox', { name: 'E-mail' })).toBeInTheDocument();
  });
});
