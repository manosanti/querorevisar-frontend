// Lookup result (v14 card with the primary border): plate, model, product · date, colored summary, sections
// as cells, legal note, PDF (full report) and "Nova consulta".
import { api, type LookupResult } from '@qr/api-client';
import { lookupProduct } from '@qr/core';
import { Button, PlateTag, Skeleton, ToneBadge, cn } from '@qr/ui';
import { useQuery } from '@tanstack/react-query';
import { useNavigate } from '@tanstack/react-router';
import { Page } from '../../components/Page.tsx';
import { qk } from '../../lib/data/query.ts';

const SUMMARY_TONE = {
  ok: 'bg-primary-tint text-primary-strong',
  warn: 'bg-warn-bg text-warn-fg',
  over: 'bg-over-bg text-over-label',
} as const;

export const lookupDate = (iso: string) =>
  new Date(iso).toLocaleDateString('pt-BR', { day: 'numeric', month: 'short', year: 'numeric' }).replace('.', '');

export function useLookup(id: string) {
  return useQuery({ queryKey: qk.lookup(id), queryFn: () => api.getLookup(id), staleTime: Infinity });
}

export function LookupSections({ result }: { result: LookupResult }) {
  return (
    <>
      <div className={cn('rounded-14 px-[18px] py-3.5 text-[16px] font-extrabold', SUMMARY_TONE[result.summary.tone])}>
        {result.summary.text}
      </div>
      {result.sections.map(sec => (
        <section key={sec.key} className="flex flex-col gap-2.5">
          <h2 className="m-0 text-[16px] font-extrabold">{sec.title}</h2>
          <div className="grid grid-cols-[repeat(auto-fill,minmax(min(200px,100%),1fr))] gap-2.5">
            {sec.rows.map(row => (
              <div key={row.label} className="flex flex-col gap-2 rounded-14 bg-surface-cool px-4 py-3.5">
                <span className="text-[13.5px] text-ink-3">{row.label}</span>
                {row.tone ? (
                  <ToneBadge tone={row.tone} className="self-start">
                    {row.value}
                  </ToneBadge>
                ) : (
                  <span className="font-bold tabular-nums">{row.value}</span>
                )}
              </div>
            ))}
          </div>
        </section>
      ))}
      <div className="text-[12.5px] text-pretty text-ink-3">
        Dados das bases consultadas no momento da pesquisa. Confira a documentação do veículo antes de fechar negócio.
      </div>
    </>
  );
}

export function ConsultaResult({ id }: { id: string }) {
  const navigate = useNavigate();
  const { data: r, isError } = useLookup(id);
  const back = () => void navigate({ to: '/consultas', search: { modo: 'outro' } });

  return (
    <Page>
      <section className="qr-pop flex flex-col gap-[18px] rounded-24 border-2 border-primary bg-white p-5 tablet:p-6">
        {r ? (
          <>
            <div className="flex flex-wrap items-center gap-4">
              <PlateTag plate={r.plate} size="lg" />
              <div className="min-w-[200px] flex-1">
                <h2 className="m-0 font-display text-[24px] font-extrabold">
                  {r.vehicle.model} {r.vehicle.year}
                </h2>
                <div className="text-[14px] text-ink-3">
                  {lookupProduct(r.product).name} · {lookupDate(r.createdAt)}
                </div>
              </div>
              <Button variant="outline" size="md" onClick={back}>
                Nova consulta
              </Button>
            </div>
            <LookupSections result={r} />
            {r.product === 'laudo' ? (
              <Button className="self-start" onClick={() => void navigate({ to: '/laudo/$id', params: { id } })}>
                Baixar laudo em PDF
              </Button>
            ) : null}
          </>
        ) : isError ? (
          <div className="text-muted">Não foi possível abrir esta consulta. Verifique a conexão e tente de novo.</div>
        ) : (
          <div aria-busy="true" className="flex flex-col gap-3">
            <Skeleton style={{ width: 140, height: 40 }} />
            <Skeleton style={{ width: '70%', height: 28 }} />
            <Skeleton className="rounded-14" style={{ height: 52 }} />
            <Skeleton style={{ height: 200 }} />
          </div>
        )}
      </section>
    </Page>
  );
}
