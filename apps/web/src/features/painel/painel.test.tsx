// v14 overview (docs/reference/QueroRevisar v14.dc.html, "VISÃO GERAL") over the demo data.
import { act, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeAll, describe, expect, it } from 'vitest';
import { demo, renderAt, resetDemo, setupDemoApp, setWidth } from '../../test/demo-app.tsx';

beforeAll(setupDemoApp);
afterEach(() => setWidth(1024));

const loaded = () => screen.findByText('Saúde do carro', {}, { timeout: 20000 });

describe('Visão geral', () => {
  it('hides the plate tag when the vehicle has no plate and shows it when it has one', async () => {
    resetDemo();
    await renderAt('/');
    await loaded();
    expect(screen.queryByLabelText(/^Placa /)).not.toBeInTheDocument();

    resetDemo(s => {
      s.vehicles[0]!.plate = 'RQX4B21';
    });
    await renderAt('/');
    await loaded();
    expect(screen.getByLabelText('Placa RQX4B21')).toHaveTextContent('RQX4B21');
  });

  it('uses the motorcycle picture for a moto', async () => {
    resetDemo(s => {
      Object.assign(s.vehicles[0]!, { type: 'moto', brand: 'Honda', model: 'CG 160', year: 2022 });
    });
    await renderAt('/');
    const hero = await screen.findByRole('region', { name: 'Sua moto' }, { timeout: 20000 });
    expect(within(hero).getByText('Saúde da moto')).toBeInTheDocument();
    expect(within(hero).getByText('Honda CG 160 2022')).toBeInTheDocument();
    expect(within(hero).getAllByRole('presentation')[0]).toHaveAttribute('src', expect.stringContaining('icone-moto'));
  });

  it('"Está certo" confirms the estimate', async () => {
    resetDemo();
    await renderAt('/');
    await loaded();
    expect(screen.getByText(/^Km estimada hoje · média de 1\.100 km\/mês$/)).toBeInTheDocument();
    await act(async () => {
      await userEvent.click(screen.getByRole('button', { name: 'Está certo' }));
    });
    expect(await screen.findByRole('button', { name: 'Confirmada ✓' })).toBeDisabled();
    expect(screen.getByText(/^Km confirmada hoje/)).toBeInTheDocument();
  });

  it('offers the plate lookup only while lookups are on', async () => {
    resetDemo(s => {
      s.me.flags.vehicleLookups = false;
    });
    await renderAt('/');
    await loaded();
    expect(screen.queryByText('Vai comprar um usado? Confira a placa antes.')).not.toBeInTheDocument();

    resetDemo();
    await renderAt('/');
    await loaded();
    expect(screen.getByText('Vai comprar um usado? Confira a placa antes.')).toBeInTheDocument();
  });

  it('draws the FIPE chart from two or more monthly snapshots', async () => {
    const point = (referenceMonth: string, valueCents: number) => ({ referenceMonth, valueCents });
    resetDemo(s => {
      Object.assign(s.vehicles[0]!, { fipeBrandCode: '23', fipeModelCode: '5585', fipeYearCode: '2019-1' });
    });
    demo.fipe = {
      valueCents: 11248000,
      referenceMonth: 'dezembro de 2026',
      deltaPct30d: -0.8,
      updatedAt: new Date().toISOString(),
      history: [
        point('outubro de 2026', 11360000),
        point('novembro de 2026', 11338000),
        point('dezembro de 2026', 11248000),
      ],
    };
    await renderAt('/');
    const card = await screen.findByRole('region', { name: 'Tabela FIPE do seu Onix' }, { timeout: 20000 });
    expect(await within(card).findByText('R$ 112.480')).toBeInTheDocument();
    expect(within(card).getByText('−0,8% em 30 dias')).toBeInTheDocument();
    expect(within(card).getByRole('img', { name: 'Tabela FIPE nos últimos 3 meses' })).toBeInTheDocument();

    resetDemo(s => {
      Object.assign(s.vehicles[0]!, { fipeBrandCode: '23', fipeModelCode: '5585', fipeYearCode: '2019-1' });
    });
    demo.fipe = {
      valueCents: 11248000,
      referenceMonth: 'dezembro de 2026',
      deltaPct30d: 0,
      updatedAt: new Date().toISOString(),
      history: [point('dezembro de 2026', 11248000)],
    };
    await renderAt('/');
    const single = await screen.findByRole('region', { name: 'Tabela FIPE do seu Onix' }, { timeout: 20000 });
    await within(single).findByText('R$ 112.480');
    expect(within(single).queryByRole('img')).not.toBeInTheDocument();
  });

  it('"Completar o carro" refuses a km above the estimate', async () => {
    resetDemo();
    await renderAt('/');
    await loaded();
    await act(async () => {
      await userEvent.click(screen.getByRole('button', { name: 'Completar agora' }));
    });
    const dialog = await screen.findByRole('dialog', { name: 'Completar o carro' });
    expect(within(dialog).getByText(/^Com quantos km você trocou /)).toBeInTheDocument();
    await userEvent.type(within(dialog).getByRole('textbox', { name: 'Km da última troca' }), '99999');
    await act(async () => {
      await userEvent.click(within(dialog).getByRole('button', { name: 'Salvar e continuar' }));
    });
    expect(await screen.findByText(/^O km não pode passar de /)).toBeInTheDocument();
    expect(within(dialog).getByRole('textbox', { name: 'Km da última troca' })).toHaveValue('99.999');
  });

  it('"Completar o carro" closes on "Fechar"', async () => {
    resetDemo();
    await renderAt('/');
    await loaded();
    await act(async () => {
      await userEvent.click(screen.getByRole('button', { name: 'Completar agora' }));
    });
    const dialog = await screen.findByRole('dialog', { name: 'Completar o carro' });
    await act(async () => {
      await userEvent.click(within(dialog).getByRole('button', { name: 'Fechar' }));
    });
    expect(screen.queryByRole('dialog', { name: 'Completar o carro' })).not.toBeInTheDocument();
  });
});
