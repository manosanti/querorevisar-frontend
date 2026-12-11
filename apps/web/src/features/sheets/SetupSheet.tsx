// "Completar o carro" (v14 modal "setup"): asks the km of the last change of each main item without a record,
// one at a time. Answers become records without cost; "Não sei, pular" skips the item for this round.
import { fmtInt, intervalText, parseNumber } from '@qr/core';
import { Button, cn, toast } from '@qr/ui';
import { useRef, useState } from 'react';
import { DialogHeader } from '../../components/DialogHeader.tsx';
import { saveRecord } from '../../lib/actions.ts';
import { useAppModel } from '../../lib/model.ts';
import { closeSheet } from '../../lib/ui-store.ts';

const lowerFirst = (s: string) => s.charAt(0).toLowerCase() + s.slice(1);

export function SetupSheet() {
  const m = useAppModel();
  const vehicle = m.vehicle!;
  // The queue is fixed when the dialog opens; saved and skipped items leave it.
  const [queue] = useState(() => m.unregisteredKey.map(r => r.item));
  const [at, setAt] = useState(0);
  const [draft, setDraft] = useState('');
  const inFlight = useRef(false);
  const item = queue[at];
  if (!item) return null;

  const next = () => {
    setDraft('');
    if (at + 1 < queue.length) setAt(at + 1);
    else closeSheet();
  };
  const save = async () => {
    const km = parseNumber(draft);
    if (!km || inFlight.current) return;
    if (km > m.estKm) {
      toast(`O km não pode passar de ${fmtInt(m.estKm)}`, 'err');
      return;
    }
    inFlight.current = true;
    const ok = await saveRecord(
      vehicle.id,
      { itemId: item.id, km, date: '', costCents: null, brand: '', where: 'shop' },
      { quiet: true },
    ).finally(() => {
      inFlight.current = false;
    });
    if (!ok) return;
    if (at + 1 >= queue.length) toast('Todos os itens acompanhados');
    next();
  };

  return (
    <div className="flex flex-col gap-[18px]">
      <DialogHeader title="Completar o carro" onClose={closeSheet} />
      <div aria-hidden="true" className="flex gap-1">
        {queue.map((q, i) => (
          <span key={q.id} className={cn('h-1.5 flex-1 rounded-[3px]', i < at ? 'bg-primary' : 'bg-border')} />
        ))}
      </div>
      <div className="py-2 text-center">
        <div className="text-[13.5px] text-muted">
          Item {at + 1} de {queue.length} · {item.categoryName}
        </div>
        <div className="mt-1 text-[24px] font-semibold tracking-[-0.02em] text-balance">
          Com quantos km você trocou {lowerFirst(item.name)}?
        </div>
        <div className="mt-1.5 text-[14.5px] text-muted">Troca a cada {intervalText(item)}.</div>
      </div>
      <input
        aria-label="Km da última troca"
        inputMode="numeric"
        placeholder="Ex.: 40.000"
        className="h-[60px] rounded-12 border border-border px-4 text-center text-[26px] font-semibold tabular-nums"
        value={draft}
        onChange={e => {
          const n = parseNumber(e.target.value);
          setDraft(n === null ? '' : fmtInt(n));
        }}
      />
      <div className="grid grid-cols-[1fr_1.6fr] gap-2.5">
        <Button variant="soft" onClick={next}>
          Não sei, pular
        </Button>
        <Button disabled={!draft} onClick={() => void save()}>
          Salvar e continuar
        </Button>
      </div>
    </div>
  );
}
