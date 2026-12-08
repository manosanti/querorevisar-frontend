// Consultas: right panel (≥768) over the last tab, full screen on mobile.
import { SidePanel } from '@qr/ui';
import { createFileRoute, Navigate, Outlet, useNavigate } from '@tanstack/react-router';
import { BackgroundTab } from '../../components/TabRoute.tsx';
import { useAppModel } from '../../lib/model.ts';
import { goBack } from '../../lib/navigation.ts';

export const Route = createFileRoute('/_app/consultas')({
  validateSearch: (s: Record<string, unknown>): { modo?: 'outro' | 'meu'; placa?: string } => ({
    ...(s.modo === 'meu' || s.modo === 'outro' ? { modo: s.modo } : {}),
    ...(typeof s.placa === 'string' && /^[A-Z0-9]{1,7}$/.test(s.placa) ? { placa: s.placa } : {}),
  }),
  component: ConsultasLayout,
});

function ConsultasLayout() {
  const navigate = useNavigate();
  const { lookupsOn, loaded } = useAppModel();
  // Wait for the flags: a link opened before they load must not bounce to the panel.
  if (loaded && !lookupsOn) return <Navigate to="/" replace />;
  return (
    <>
      <BackgroundTab />
      <SidePanel open label="Consultas" onClose={() => goBack(navigate, '/')}>
        <Outlet />
      </SidePanel>
    </>
  );
}
