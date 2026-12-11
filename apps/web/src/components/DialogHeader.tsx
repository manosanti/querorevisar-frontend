// Header of the v14 modals: title and the round "✕" close button (docs/reference/QueroRevisar v14.dc.html, modal).

export function DialogHeader({ title, onClose }: { title: string; onClose: () => void }) {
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
