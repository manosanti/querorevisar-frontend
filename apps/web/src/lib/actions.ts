// User actions: validate with the domain rules (exact prototype messages), then write through the outbox.
import { applyKmUpdate, fmtInt } from '@qr/core';
import type { RecordCreate, Vehicle, VehicleCreate } from '@qr/api-client';
import { toast } from '@qr/ui';
import { track } from './analytics.ts';
import { enqueue, enqueueAll } from './data/sync.ts';
import { newId } from './ids.ts';
import type { OutboxMutation, MutationPayloads } from './data/state.ts';
import type { SyncMutationType } from '@qr/api-client';

function mutation<T extends SyncMutationType>(type: T, payload: MutationPayloads[T]): OutboxMutation<T> {
  return { id: newId(), type, payload, clientTime: new Date().toISOString() };
}

export async function createVehicle(input: Omit<VehicleCreate, 'id'>): Promise<string> {
  const id = newId();
  await enqueue(mutation('vehicle.upsert', { ...input, id }));
  track('vehicle_created', { type: input.type });
  return id;
}

export async function archiveVehicle(id: string): Promise<void> {
  await enqueue(mutation('vehicle.archive', { id }));
}

export async function restoreVehicle(id: string): Promise<void> {
  await enqueue(mutation('vehicle.restore', { id }));
}

export async function deleteVehicle(id: string): Promise<void> {
  await enqueue(mutation('vehicle.delete', { id }));
}

/** "Salvar" in "Rodou quanto?": returns false (and shows the error) when the km is invalid. */
export async function updateKm(vehicle: Vehicle, km: number | null, maxRecordKm: number): Promise<boolean> {
  if (km === null) {
    toast('Digite o km do painel ou toque em "Está certo"', 'err');
    return false;
  }
  const check = applyKmUpdate(vehicle, km, maxRecordKm);
  if (!check.ok) {
    toast(check.error, 'err');
    return false;
  }
  await enqueue(mutation('vehicle.km', { id: vehicle.id, km }));
  track('km_updated', { mode: 'manual' });
  toast('Km atualizada');
  return true;
}

export async function confirmKm(vehicle: Vehicle): Promise<void> {
  await enqueue(mutation('vehicle.km', { id: vehicle.id, confirmEstimate: true }));
  track('km_updated', { mode: 'confirm' });
  toast('Km confirmada');
}

export interface RecordDraft {
  itemId: string | null;
  km: number | null;
  date: string;
  costCents: number | null;
  brand: string;
  where: 'home' | 'shop';
}

/** Message of the first rule docs/domain.md#registro breaks, or null. */
function recordError(draft: RecordDraft): string | null {
  if (!draft.itemId) return 'Escolha o item que você trocou';
  if (draft.km === null || draft.km <= 0) return 'Informe o km de quando trocou';
  if (draft.date && new Date(`${draft.date}T12:00`).getTime() > Date.now()) return 'A data não pode ser no futuro';
  return null;
}

function recordMutation(vehicleId: string, draft: RecordDraft): OutboxMutation {
  const payload: RecordCreate = {
    id: newId(),
    vehicleId,
    itemId: draft.itemId!,
    km: Math.round(draft.km!),
    date: draft.date || null,
    costCents: draft.costCents,
    brand: draft.brand.trim() || null,
    where: draft.where,
  };
  return mutation('record.upsert', payload);
}

/** "Salvar" in "Registrar troca". Validations and messages from docs/domain.md#registro. */
export async function saveRecord(
  vehicleId: string,
  draft: RecordDraft,
  opts: { quiet?: boolean } = {},
): Promise<boolean> {
  const error = recordError(draft);
  if (error) {
    toast(error, 'err');
    return false;
  }
  await enqueue(recordMutation(vehicleId, draft));
  track('record_created', { where: draft.where, hasCost: draft.costCents !== null, hasDate: !!draft.date });
  if (!opts.quiet) toast('Troca registrada');
  return true;
}

/** Total cost split equally in cents; the remainder goes to the first record. */
export function splitCost(totalCents: number | null, n: number): Array<number | null> {
  if (totalCents === null || n < 1) return Array.from({ length: n }, () => null);
  const each = Math.floor(totalCents / n);
  return Array.from({ length: n }, (_, i) => (i === 0 ? totalCents - each * (n - 1) : each));
}

/**
 * v14 "Salvar {n} trocas": one record per item with the same km, date, brand and place, validated once and queued
 * in a single outbox write (all or nothing).
 */
export async function saveRecords(
  vehicleId: string,
  draft: Omit<RecordDraft, 'itemId'> & { itemIds: string[] },
): Promise<boolean> {
  const error = recordError({ ...draft, itemId: draft.itemIds[0] ?? null });
  if (error) {
    toast(error, 'err');
    return false;
  }
  const costs = splitCost(draft.costCents, draft.itemIds.length);
  await enqueueAll(
    draft.itemIds.map((itemId, i) => recordMutation(vehicleId, { ...draft, itemId, costCents: costs[i] ?? null })),
  );
  for (const cost of costs)
    track('record_created', { where: draft.where, hasCost: cost !== null, hasDate: !!draft.date });
  toast(draft.itemIds.length > 1 ? `${draft.itemIds.length} trocas registradas` : 'Troca registrada');
  return true;
}

export const kmHint = (km: number | null, estKm: number): string =>
  km !== null && km > estKm
    ? `Maior que a km estimada. Vamos atualizar a km atual para ${fmtInt(km)}.`
    : 'O km do painel no dia da troca, não o de hoje.';
