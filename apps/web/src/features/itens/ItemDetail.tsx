// Item dialog (v14 modal "item"): status, category and source, description, the situation box with bar and
// "Trocado em / Vence em", the changes registered and "Registrar troca". Full screen on phones.
import { dateShortBR, fmtInt, money, STATUS_LABEL } from '@qr/core';
import { Button, ProgressBar, SidePanel, StatusBadge } from '@qr/ui';
import { useNavigate } from '@tanstack/react-router';
import { useAppModel } from '../../lib/model.ts';
import { FREE_HISTORY_NOTICE, withinPlan } from '../../lib/history.ts';
import { goBack } from '../../lib/navigation.ts';
import { openSheet } from '../../lib/ui-store.ts';

function Header({ title, onClose }: { title: string; onClose: () => void }) {
  return (
    <div className="flex items-center gap-3">
      <h2 className="m-0 flex-1 text-[18px] font-semibold">{title}</h2>
      <button
        type="button"
        aria-label="Fechar"
        onClick={onClose}
        className="h-[30px] w-[30px] shrink-0 rounded-full border-0 bg-line-soft text-ink-2"
      >
        ✕
      </button>
    </div>
  );
}

export function ItemDetail({ itemId }: { itemId: string }) {
  const m = useAppModel();
  const navigate = useNavigate();
  const close = () => goBack(navigate, '/itens');
  const row = m.rows.find(r => r.item.id === itemId);
  const body = 'flex flex-col gap-[18px] px-[22px] pt-[18px] pb-[30px] tablet:px-[26px] tablet:py-6';
  if (!row) {
    return (
      <SidePanel open label="Item" onClose={close}>
        <div className={body}>
          <Header title="Item" onClose={close} />
          <div className="text-muted">Item não encontrado para este veículo.</div>
        </div>
      </SidePanel>
    );
  }
  const { item, status: s } = row;
  const showParts = (m.me?.flags.partsMarketplace ?? false) && !item.insp && s.key !== 'ok';
  const all = m.vehicleRecords.filter(r => r.itemId === item.id);
  // The status uses every record (alerts are never hidden); the list follows the plan's history window.
  const records = withinPlan(all, m.plan).sort((a, b) => b.km - a.km);
  const hidden = records.length < all.length;
  const from = s.record ? `Trocado em ${fmtInt(s.record.km)} km` : 'Sem registro';
  const to = s.dueKm ? `Vence em ${fmtInt(s.dueKm)} km` : item.months ? 'Vence pelo tempo' : '';

  return (
    <SidePanel open label={item.name} onClose={close}>
      <div className={body}>
        <Header title={item.name} onClose={close} />
        <div className="flex flex-wrap items-center gap-2.5">
          <StatusBadge status={s.key} filledNone>
            {STATUS_LABEL[s.key]}
          </StatusBadge>
          <span className="text-[13.5px] text-muted">
            {item.categoryName} · {item.source}
          </span>
        </div>
        <div className="-mt-1.5 text-[15px] text-ink-2">{item.desc}</div>
        <div className="rounded-16 bg-page p-[18px]">
          <div className="text-[20px] font-semibold tracking-[-0.01em]">{row.line}</div>
          <ProgressBar status={s.key} percent={row.barPct} height={6} label={item.name} className="mt-3.5 mb-2" />
          <div className="flex justify-between gap-2.5 text-[13px] text-muted tabular-nums">
            <span>{from}</span>
            <span>{to}</span>
          </div>
        </div>
        <div>
          <div className="mb-1 text-[14px] text-muted">Trocas registradas</div>
          {records.map(r => (
            <div key={r.id} className="flex justify-between gap-3 border-t border-line-soft py-[11px]">
              <span>
                <b>{r.date ? dateShortBR(r.date) : 'Sem data'}</b>{' '}
                <span className="text-muted">· {r.where === 'shop' ? 'No mecânico' : 'Em casa'}</span>
              </span>
              <span className="text-right tabular-nums">
                {fmtInt(r.km)} km · {r.costCents ? money(r.costCents) : '—'}
              </span>
            </div>
          ))}
          {!all.length ? (
            <div className="border-t border-line-soft py-[11px] text-muted">Nenhuma troca registrada ainda.</div>
          ) : null}
          {hidden ? (
            <div className="mt-1 rounded-12 bg-primary-tint px-3.5 py-2.5 text-[13.5px] text-primary-strong">
              {FREE_HISTORY_NOTICE}
            </div>
          ) : null}
        </div>
        <Button
          block
          onClick={() => {
            close();
            openSheet({ type: 'register', itemId: item.id });
          }}
        >
          Registrar troca
        </Button>
        {showParts ? (
          <Button block variant="outline" onClick={() => openSheet({ type: 'parts', itemId: item.id })}>
            Ver peças compatíveis
          </Button>
        ) : null}
      </div>
    </SidePanel>
  );
}
