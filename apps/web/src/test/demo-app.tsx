// Demo app for integration tests: the real router + screens over a seeded /v1/sync (prototype demo data),
// with fetch stubbed. Tests change `demo.sync` (plan, flags, vehicles) and call `resetDemo()` before rendering.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { MaintenanceRecord, SyncResponse, VehicleFipe } from '@qr/api-client';
import { QueryClientProvider } from '@tanstack/react-query';
import { createMemoryHistory, createRouter, RouterProvider } from '@tanstack/react-router';
import { cleanup, render } from '@testing-library/react';
import { vi } from 'vitest';
import { initAuth, useAuth } from '../lib/auth/store.ts';
import { qk, queryClient } from '../lib/data/query.ts';
import type { LocalState } from '../lib/data/state.ts';
import { useUi } from '../lib/ui-store.ts';
import { routeTree } from '../routeTree.gen.ts';

const DAY = 864e5;
const uid = (n: number) => `01920000-0000-7000-8000-${String(n).padStart(12, '0')}`;
const V1 = uid(100);
const now = Date.now();
const iso = (ms: number) => new Date(ms).toISOString();
const date = (daysAgo: number) => iso(now - daysAgo * DAY).slice(0, 10);
const root = join(import.meta.dirname, '..', '..', '..', '..');
const catalogFile = JSON.stringify({
  version: 1,
  catalog: JSON.parse(readFileSync(join(root, 'data', 'catalog.json'), 'utf8')),
  plans: JSON.parse(readFileSync(join(root, 'data', 'planos.json'), 'utf8')).plans,
});

const rec = (
  id: string,
  itemId: string,
  km: number,
  daysAgo: number | null,
  costCents: number | null,
  brand: string | null,
  where: 'home' | 'shop',
): MaintenanceRecord => ({
  id,
  vehicleId: V1,
  itemId,
  km,
  date: daysAgo === null ? null : date(daysAgo),
  costCents,
  brand,
  where,
  createdAt: iso(now - DAY),
  updatedAt: iso(now - DAY),
});

// prototype demoState(): Chevrolet Onix 2019, 48.000 km informed 61 days ago, 1.100 km/month
const baseSync: SyncResponse = {
  cursor: 'c1',
  full: true,
  catalogVersion: 1,
  me: {
    id: '00000000-0000-7000-8000-000000000001',
    isAnonymous: false,
    name: 'Rafael',
    email: 'rafael@email.com',
    plan: 'free',
    premiumUntil: null,
    credits: 0,
    flags: { appleLogin: false, partsMarketplace: false, ads: true, vehicleLookups: true, fipeCard: true },
  },
  vehicles: [
    {
      id: V1,
      type: 'car',
      brand: 'Chevrolet',
      model: 'Onix',
      year: 2019,
      plate: null,
      km: 48000,
      kmAt: iso(now - 61 * DAY),
      kmPerMonth: 1100,
      fipeBrandCode: null,
      fipeModelCode: null,
      fipeYearCode: null,
      fipeCode: null,
      status: 'active',
      position: 0,
      archivedAt: null,
      createdAt: iso(now - 100 * DAY),
      updatedAt: iso(now - 61 * DAY),
    },
  ],
  records: [
    rec(uid(1), 'm1', 41500, 172, 18900, 'Lubrax', 'home'),
    rec(uid(2), 'm2', 41500, 172, 3200, null, 'home'),
    rec(uid(3), 'm45', 39700, 260, 12900, 'Cobreq', 'home'),
    rec(uid(4), 'm52', 31000, 790, 6000, null, 'shop'),
    rec(uid(5), 'm27', 46000, 90, 4500, 'Tecfil', 'home'),
    rec(uid(6), 'm32', 38000, null, null, 'NGK', 'home'),
    rec(uid(7), 'm21', 10000, 1300, 48000, null, 'shop'),
  ],
  lookups: [],
  deleted: { vehicles: [], records: [] },
};

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });
}

/** Seeds the dev session and the fetch stub; call once in beforeAll. */
export async function setupDemoApp(): Promise<void> {
  localStorage.setItem(
    'qr-dev-session',
    JSON.stringify({
      accessToken: 'test-token',
      user: { id: baseSync.me.id, isAnonymous: false, email: 'rafael@email.com', name: 'Rafael' },
      expiresAt: iso(now + DAY),
    }),
  );
  vi.stubGlobal(
    'fetch',
    vi.fn(async (input: RequestInfo | URL) => {
      const url = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url;
      if (url.includes('/catalog.v1.json'))
        return new Response(catalogFile, { headers: { 'Content-Type': 'application/json' } });
      if (url.includes('/v1/sync')) return json(demo.sync);
      if (url.includes('/fipe') && demo.fipe) return json(demo.fipe);
      return json({ type: '/problems/not-found', title: 'Não encontrado', status: 404, code: 'not-found' }, 404);
    }),
  );
  await initAuth();
}

export async function renderAt(path: string) {
  const router = createRouter({
    routeTree,
    context: { queryClient },
    history: createMemoryHistory({ initialEntries: [path] }),
  });
  render(
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
    </QueryClientProvider>,
  );
  return router;
}

export const demo: { sync: SyncResponse; fipe: VehicleFipe | null } = { sync: structuredClone(baseSync), fipe: null };
export { V1 };

/** Back to the seeded data (optionally patched), with empty caches and a fresh UI store. */
export function resetDemo(patch: (s: SyncResponse) => void = () => {}): void {
  cleanup();
  demo.sync = structuredClone(baseSync);
  demo.fipe = null;
  patch(demo.sync);
  queryClient.clear();
  useUi.setState({ sheet: null, activeVehicleId: null });
  const user = {
    id: baseSync.me.id,
    isAnonymous: demo.sync.me.isAnonymous,
    email: demo.sync.me.email,
    name: demo.sync.me.name,
  };
  useAuth.setState({ session: { accessToken: 'test-token', user } });
}

/** Viewport width read by useBreakpoint (jsdom matchMedia stub in test/setup.ts). */
export function setWidth(px: number): void {
  Object.defineProperty(window, 'innerWidth', { configurable: true, value: px });
}

/** Records in the local (optimistic) state, as the screens see them. */
export function localRecords(): MaintenanceRecord[] {
  return queryClient.getQueryData<LocalState>(qk.sync(baseSync.me.id))?.records ?? [];
}
