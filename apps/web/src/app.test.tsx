// Integration: the real router + screens over the prototype demo data (test/demo-app.tsx).
import { act, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { renderAt, resetDemo, setupDemoApp } from './test/demo-app.tsx';

beforeAll(setupDemoApp);
beforeEach(() => resetDemo());

describe('app screens with the prototype demo data', () => {
  it('Painel shows the vehicle, counters, attention list and unregistered chips', async () => {
    await renderAt('/');
    expect(await screen.findByText('Precisa de atenção', {}, { timeout: 20000 })).toBeInTheDocument();
    expect(screen.getByRole('region', { name: 'Chevrolet Onix' })).toHaveTextContent('Chevrolet · 2019');
    expect(screen.getByText('Km estimada')).toBeInTheDocument();
    const attention = screen.getByRole('region', { name: 'Precisa de atenção' });
    expect(within(attention).getByText('Correia dentada')).toBeInTheDocument();
    expect(within(attention).getAllByText('Vencido').length).toBeGreaterThan(0);
    expect(screen.getByText('Consultar uma placa')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Conferir o meu Onix' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /vencido/ })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Registrar troca' })).toBeInTheDocument();
  });

  it('Itens groups by category and filters', async () => {
    await renderAt('/itens');
    expect(await screen.findByRole('textbox', { name: 'Buscar item' }, { timeout: 20000 })).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 1, name: 'Manutenção' })).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Precisa de atenção' }));
    expect(await screen.findByText('Correia dentada')).toBeInTheDocument();
    await userEvent.type(screen.getByRole('textbox', { name: 'Buscar item' }), 'zzzz');
    expect(await screen.findByText('Nenhum item encontrado.')).toBeInTheDocument();
  });

  it('Histórico lists the records with totals and the 12-month notice', async () => {
    await renderAt('/historico');
    expect(await screen.findByText('Trocas registradas', {}, { timeout: 20000 })).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 1, name: 'Histórico' })).toBeInTheDocument();
    expect(screen.getByText('Óleo do motor')).toBeInTheDocument();
    expect(
      screen.getByText('O plano grátis mostra os últimos 12 meses. O histórico completo está no Premium.'),
    ).toBeInTheDocument();
  });

  it('Conta shows profile, vehicles and plans', async () => {
    await renderAt('/conta');
    expect(await screen.findByText('rafael@email.com · Plano Grátis', {}, { timeout: 20000 })).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 1, name: 'Plano e créditos' })).toBeInTheDocument();
    expect(screen.getByText('Ativo')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Assinar Premium' })).toBeInTheDocument();
  });

  it('opening the km sheet shows the estimate text', async () => {
    await renderAt('/');
    await screen.findByText('Precisa de atenção', {}, { timeout: 20000 });
    await act(async () => {
      await userEvent.click(screen.getByRole('button', { name: 'Atualizar km' }));
    });
    const dialog = await screen.findByRole('dialog', { name: 'Atualizar km' });
    expect(within(dialog).getByText('Rodou quanto?')).toBeInTheDocument();
    expect(within(dialog).getByText(/pela sua média de 1\.100 km por mês/)).toBeInTheDocument();
  });
});
