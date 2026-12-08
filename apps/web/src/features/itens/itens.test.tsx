// v14 "Manutenção" (docs/reference/QueroRevisar v14.dc.html, section "MANUTENÇÃO") over the demo data.
import { act, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeAll, describe, expect, it } from 'vitest';
import { renderAt, resetDemo, setupDemoApp, setWidth } from '../../test/demo-app.tsx';

beforeAll(setupDemoApp);
afterEach(() => setWidth(1024));

const list = () => screen.findByRole('table', { name: 'Itens do veículo' }, { timeout: 20000 });

describe('Manutenção', () => {
  it('filters by "Precisa de atenção" with counts on the segmented control', async () => {
    resetDemo();
    setWidth(1440);
    await renderAt('/itens');
    await list();
    const filter = screen.getByRole('button', { name: /^Precisa de atenção \d+$/ });
    await act(async () => {
      await userEvent.click(filter);
    });
    expect(filter).toHaveAttribute('aria-pressed', 'true');
    // Item rows are the ones with a "Registrar" button (not the column or category headers).
    const rows = within(await list())
      .getAllByRole('row')
      .filter(r => within(r).queryByRole('button', { name: 'Registrar' }));
    expect(rows.length).toBeGreaterThan(0);
    for (const row of rows) expect(row).toHaveTextContent(/Vencido|Atenção/);
  });

  it('"Registrar" on a row opens the register dialog for that item, not the detail', async () => {
    resetDemo();
    setWidth(1440);
    await renderAt('/itens');
    const row = within(await list()).getByRole('row', { name: /Correia dentada/ });
    await act(async () => {
      await userEvent.click(within(row).getByRole('button', { name: 'Registrar' }));
    });
    const dialog = await screen.findByRole('dialog', { name: 'Registrar troca' });
    expect(within(dialog).getByText('Correia dentada')).toBeInTheDocument();
    expect(screen.queryByRole('dialog', { name: 'Correia dentada' })).not.toBeInTheDocument();
  });

  it('the item dialog shows the situation and the changes registered', async () => {
    resetDemo();
    setWidth(1440);
    await renderAt('/itens/m1');
    const dialog = await screen.findByRole('dialog', { name: 'Óleo do motor' }, { timeout: 20000 });
    expect(within(dialog).getByText('Trocas registradas')).toBeInTheDocument();
    expect(within(dialog).getByText('Trocado em 41.500 km')).toBeInTheDocument();
    expect(within(dialog).getByText('41.500 km · R$ 189,00')).toBeInTheDocument();
    expect(within(dialog).getByRole('button', { name: 'Registrar troca' })).toBeInTheDocument();
  });
});
