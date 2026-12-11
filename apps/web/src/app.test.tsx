// Integration: the real router + screens over the prototype demo data (test/demo-app.tsx).
import { act, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { renderAt, resetDemo, setupDemoApp } from './test/demo-app.tsx';

beforeAll(setupDemoApp);
beforeEach(() => resetDemo());

describe('app screens with the prototype demo data', () => {
  it('Visão geral shows the hero, the road, the attention card and the lookup banner', async () => {
    await renderAt('/');
    const hero = await screen.findByRole('region', { name: 'Seu carro' }, { timeout: 20000 });
    expect(hero).toHaveTextContent('Chevrolet Onix 2019');
    expect(within(hero).getByText(/^Km estimada hoje/)).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Próximas paradas na estrada' })).toBeInTheDocument();
    const attention = screen.getByRole('region', { name: 'Precisa de atenção' });
    expect(within(attention).getByText('Correia dentada')).toBeInTheDocument();
    expect(within(attention).getAllByText('Vencido').length).toBeGreaterThan(0);
    expect(screen.getByText('Vai comprar um usado? Confira a placa antes.')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Registrar troca' })).toBeInTheDocument();
  });

  it('Itens groups by category and filters', async () => {
    await renderAt('/itens');
    expect(await screen.findByRole('textbox', { name: 'Buscar item' }, { timeout: 20000 })).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 1, name: 'Manutenção' })).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: /^Precisa de atenção \d+$/ }));
    expect(await screen.findByText('Correia dentada')).toBeInTheDocument();
    await userEvent.type(screen.getByRole('textbox', { name: 'Buscar item' }), 'zzzz');
    expect(await screen.findByText('Nenhum item encontrado.')).toBeInTheDocument();
  });

  it('Histórico lists the records with totals and the 12-month notice', async () => {
    await renderAt('/historico');
    expect(await screen.findByText('Gasto informado', {}, { timeout: 20000 })).toBeInTheDocument();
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
      await userEvent.click(screen.getByRole('button', { name: 'Corrigir km' }));
    });
    const dialog = await screen.findByRole('dialog', { name: 'Corrigir km' });
    expect(
      within(dialog).getByText(/pela sua média de 1\.100 km por mês\. Digite o que aparece no painel\./),
    ).toBeInTheDocument();
    expect(within(dialog).getByRole('button', { name: 'Salvar km' })).toBeInTheDocument();
  });

  it('the km sheet closes on "Fechar" and an empty km asks for the panel km', async () => {
    await renderAt('/');
    await screen.findByText('Precisa de atenção', {}, { timeout: 20000 });
    await act(async () => {
      await userEvent.click(screen.getByRole('button', { name: 'Corrigir km' }));
    });
    const dialog = await screen.findByRole('dialog', { name: 'Corrigir km' });
    await act(async () => {
      await userEvent.click(within(dialog).getByRole('button', { name: 'Salvar km' }));
    });
    expect(await screen.findByText('Digite o km do painel')).toBeInTheDocument();
    await act(async () => {
      await userEvent.click(within(dialog).getByRole('button', { name: 'Fechar' }));
    });
    expect(screen.queryByRole('dialog', { name: 'Corrigir km' })).not.toBeInTheDocument();
  });
});
