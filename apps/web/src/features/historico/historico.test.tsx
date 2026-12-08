// v14 "Histórico": month strip, filters and totals (docs/reference/QueroRevisar v14.dc.html, "HISTÓRICO").
import { act, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeAll, describe, expect, it } from 'vitest';
import { renderAt, resetDemo, setupDemoApp, setWidth } from '../../test/demo-app.tsx';

beforeAll(setupDemoApp);
afterEach(() => setWidth(1024));

describe('Histórico', () => {
  it('a month of the strip filters the list and a second click clears it', async () => {
    const y = new Date().getFullYear();
    resetDemo(s => {
      s.records[0]!.date = `${y}-02-10`; // Óleo do motor
      s.records[2]!.date = `${y}-07-15`; // m45
      s.me.plan = 'premium';
    });
    setWidth(1440);
    await renderAt('/historico');
    const list = await screen.findByRole('region', { name: 'Trocas registradas' }, { timeout: 20000 });
    // Record rows are the buttons without aria-pressed (the filter pills have it).
    const rows = () =>
      within(list)
        .getAllByRole('button')
        .filter(b => !b.hasAttribute('aria-pressed'));
    expect(within(list).getByText('Óleo do motor')).toBeInTheDocument();
    const feb = screen.getByRole('button', { name: /^Fev / });
    await act(async () => {
      await userEvent.click(feb);
    });
    expect(feb).toHaveAttribute('aria-pressed', 'true');
    expect(within(list).getByText('Óleo do motor')).toBeInTheDocument();
    expect(rows()).toHaveLength(1);
    expect(within(list).getByText('Trocas').parentElement).toHaveTextContent('Trocas 1');
    await act(async () => {
      await userEvent.click(feb);
    });
    expect(rows().length).toBeGreaterThan(1);
  });
});
