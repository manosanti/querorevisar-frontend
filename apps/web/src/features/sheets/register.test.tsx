// v14 "Registrar troca": several items at once, total cost split in cents (docs/domain.md#registro).
import { act, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeAll, describe, expect, it } from 'vitest';
import { localRecords, renderAt, resetDemo, setupDemoApp, setWidth } from '../../test/demo-app.tsx';

beforeAll(setupDemoApp);
afterEach(() => setWidth(1024));

describe('Registrar troca', () => {
  it('saves one record per chosen item and splits the total cost', async () => {
    resetDemo();
    setWidth(1440);
    await renderAt('/');
    await screen.findByText('Saúde do carro', {}, { timeout: 20000 });
    const before = localRecords().length;
    await act(async () => {
      await userEvent.click(within(screen.getByRole('banner')).getByRole('button', { name: 'Registrar troca' }));
    });
    // SheetsHost is lazy: the first dialog of a test file waits for its chunk.
    const dialog = await screen.findByRole('dialog', { name: 'Registrar troca' }, { timeout: 10000 });
    const save = within(dialog).getByRole('button', { name: 'Salvar troca' });
    await userEvent.click(within(dialog).getByRole('button', { name: 'Óleo do motor', pressed: false }));
    await userEvent.click(within(dialog).getByRole('button', { name: 'Filtro de óleo', pressed: false }));
    expect(within(dialog).getByRole('button', { name: 'Salvar 2 trocas' })).toBe(save);
    await userEvent.type(within(dialog).getByRole('textbox', { name: 'Km quando trocou' }), '49000');
    await userEvent.type(within(dialog).getByRole('textbox', { name: 'Custo total (R$)' }), '100,01');
    await act(async () => {
      await userEvent.click(save);
    });
    expect(await screen.findByText('2 trocas registradas')).toBeInTheDocument();
    const added = localRecords().slice(before);
    expect(added.map(r => [r.itemId, r.km, r.costCents, r.where])).toEqual([
      ['m1', 49000, 5001, 'shop'],
      ['m2', 49000, 5000, 'shop'],
    ]);
  });
});
