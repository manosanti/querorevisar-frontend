// "Registrar troca" (v14 modal "reg"): items as multi-select chips, then km, total cost and place in one box;
// date and part brand stay optional below. Several items save one record each (docs/domain.md#registro).
import { fmtInt, KEY_ITEMS, normalizeText, parseMoneyToCents, parseNumber } from '@qr/core';
import { Button, cn, DatePicker, InlineLabelInput, Input } from '@qr/ui';
import { useMemo, useRef, useState } from 'react';
import { kmHint, saveRecords } from '../../lib/actions.ts';
import { useAppModel } from '../../lib/model.ts';
import { closeSheet } from '../../lib/ui-store.ts';

const FIELD = 'h-[42px] min-w-0 rounded-10 border border-border bg-white px-3 text-[16px]';

export function RegisterSheet({ itemId: initialItem }: { itemId?: string | null | undefined }) {
  const m = useAppModel();
  const vehicle = m.vehicle!;
  const [picked, setPicked] = useState<string[]>(initialItem ? [initialItem] : []);
  const [q, setQ] = useState('');
  const [km, setKm] = useState('');
  const [date, setDate] = useState('');
  const [cost, setCost] = useState('');
  const [brand, setBrand] = useState('');
  const [where, setWhere] = useState<'home' | 'shop'>('shop');
  const [saving, setSaving] = useState(false);
  const kmValue = parseNumber(km);

  // Chips: the picked items first, then the main items (or the search results), at most 12 more.
  const chips = useMemo(() => {
    const nq = normalizeText(q);
    const keys = new Set<string>(KEY_ITEMS);
    const pickedItems = m.items.filter(i => picked.includes(i.id));
    const rest = m.items
      .filter(i => !picked.includes(i.id) && (nq ? normalizeText(i.name).includes(nq) : keys.has(i.name)))
      .slice(0, 12);
    return [...pickedItems, ...rest];
  }, [m.items, picked, q]);

  const toggle = (id: string) => setPicked(p => (p.includes(id) ? p.filter(x => x !== id) : [...p, id]));
  // A second tap while the first save runs would queue the records again with new ids.
  const inFlight = useRef(false);
  const save = async () => {
    if (inFlight.current) return;
    inFlight.current = true;
    setSaving(true);
    try {
      const ok = await saveRecords(vehicle.id, {
        itemIds: picked,
        km: kmValue,
        date,
        costCents: parseMoneyToCents(cost),
        brand,
        where,
      });
      if (ok) closeSheet();
    } finally {
      inFlight.current = false;
      setSaving(false);
    }
  };
  const place = (value: 'home' | 'shop', label: string) => (
    <button
      type="button"
      aria-pressed={where === value}
      onClick={() => setWhere(value)}
      className={cn(
        'h-10 flex-1 rounded-10 bg-white font-semibold',
        where === value ? 'border-2 border-primary' : 'border border-border',
      )}
    >
      {label}
    </button>
  );

  return (
    <div className="flex flex-col gap-[18px]">
      <div className="flex items-center gap-3">
        <h2 className="m-0 flex-1 text-[18px] font-semibold">Registrar troca</h2>
        <button
          type="button"
          aria-label="Fechar"
          onClick={closeSheet}
          className="h-[30px] w-[30px] shrink-0 rounded-full border-0 bg-line-soft text-ink-2"
        >
          ✕
        </button>
      </div>

      <div className="flex flex-col gap-2">
        <span className="text-[14px] text-muted">O que você trocou</span>
        <Input
          aria-label="Buscar item"
          placeholder="Buscar: óleo, pastilha, filtro…"
          value={q}
          onChange={e => setQ(e.target.value)}
        />
        <div className="flex flex-wrap gap-2">
          {chips.map(i => {
            const on = picked.includes(i.id);
            return (
              <button
                key={i.id}
                type="button"
                aria-pressed={on}
                onClick={() => toggle(i.id)}
                className={cn(
                  'h-9 rounded-18 px-3.5 text-[14px] font-semibold',
                  on
                    ? 'border-2 border-primary bg-primary-tint text-primary-strong'
                    : 'border border-border bg-white text-ink',
                )}
              >
                {i.name}
              </button>
            );
          })}
        </div>
      </div>

      <div className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-x-3.5 gap-y-3 rounded-16 bg-page px-[18px] py-4">
        <label htmlFor="reg-km" className="text-ink-2">
          Km quando trocou
        </label>
        <input
          id="reg-km"
          inputMode="numeric"
          placeholder={fmtInt(m.estKm)}
          className={cn(FIELD, 'font-semibold tabular-nums')}
          value={km}
          onChange={e => {
            const n = parseNumber(e.target.value);
            setKm(n === null ? '' : fmtInt(n));
          }}
        />
        <label htmlFor="reg-cost" className="text-ink-2">
          Custo total (R$)
        </label>
        <input
          id="reg-cost"
          inputMode="decimal"
          placeholder="Opcional"
          className={FIELD}
          value={cost}
          onChange={e => setCost(e.target.value.replace(/[^\d,]/g, ''))}
        />
        <span className="text-ink-2">Onde</span>
        <div className="flex gap-1.5" role="group" aria-label="Onde">
          {place('shop', 'No mecânico')}
          {place('home', 'Em casa')}
        </div>
      </div>
      <div className="-mt-2.5 text-[13px] text-muted">{kmHint(kmValue, m.estKm)}</div>

      <div className="flex flex-col gap-2.5">
        <DatePicker
          label="Data da troca"
          placeholder="Não lembro"
          clearLabel="Não lembro"
          max="today"
          value={date}
          onChange={setDate}
        />
        <InlineLabelInput
          label="Marca da peça"
          placeholder="Ex.: Mobil, Cobreq"
          maxLength={80}
          value={brand}
          onChange={e => setBrand(e.target.value)}
        />
      </div>

      <div className="grid grid-cols-[1fr_1.6fr] gap-2.5">
        <Button variant="soft" onClick={closeSheet}>
          Cancelar
        </Button>
        <Button loading={saving} className={picked.length ? undefined : 'opacity-50'} onClick={() => void save()}>
          {picked.length > 1 ? `Salvar ${picked.length} trocas` : 'Salvar troca'}
        </Button>
      </div>
    </div>
  );
}
