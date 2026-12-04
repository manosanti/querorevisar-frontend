// Opened from the link in the alert e-mails: works without a login (the token identifies the profile).
import { Button, toast } from '@qr/ui';
import { createFileRoute } from '@tanstack/react-router';
import { useState } from 'react';
import { env } from '../env.ts';

export const Route = createFileRoute('/alertas-por-email/$token')({ component: EmailAlerts });

function EmailAlerts() {
  const { token } = Route.useParams();
  const [on, setOn] = useState(true);
  const [busy, setBusy] = useState(false);

  const change = async (next: boolean) => {
    setBusy(true);
    const url = `${env.apiUrl}/email-alerts/${encodeURIComponent(token)}?on=${next}`;
    const status = await fetch(url, { method: 'POST' }).then(
      r => r.status,
      () => 0,
    );
    setBusy(false);
    if (status === 204) setOn(next);
    else if (status === 404) toast('Este link não vale mais.', 'err');
    else toast('Não deu certo agora. Tente de novo.', 'err');
  };

  return (
    <main className="mx-auto flex min-h-screen max-w-[480px] flex-col justify-center gap-4 bg-white px-6">
      <h1 className="text-[24px] font-bold tracking-[-0.02em]">Alertas por e-mail</h1>
      <p className="text-[15px] text-muted" role="status">
        {on
          ? 'Quer parar de receber os alertas de manutenção por e-mail? Eles continuam aparecendo no app.'
          : 'Pronto. Você não vai mais receber alertas por e-mail.'}
      </p>
      <Button block loading={busy} variant={on ? 'primary' : 'outline'} onClick={() => void change(!on)}>
        {on ? 'Parar de receber' : 'Voltar a receber'}
      </Button>
    </main>
  );
}
