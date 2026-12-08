// Consultas (v14 "Consultar placa"): a page of the shell, only while lookups are on.
import { createFileRoute, Navigate, Outlet } from '@tanstack/react-router';
import { useAppModel } from '../../lib/model.ts';

export const Route = createFileRoute('/_app/consultas')({
  validateSearch: (s: Record<string, unknown>): { modo?: 'outro' | 'meu'; placa?: string } => ({
    ...(s.modo === 'meu' || s.modo === 'outro' ? { modo: s.modo } : {}),
    ...(typeof s.placa === 'string' && /^[A-Z0-9]{1,7}$/.test(s.placa) ? { placa: s.placa } : {}),
  }),
  component: ConsultasLayout,
});

function ConsultasLayout() {
  const { lookupsOn, loaded } = useAppModel();
  // Wait for the flags: a link opened before they load must not bounce to the panel.
  if (loaded && !lookupsOn) return <Navigate to="/" replace />;
  // v14: "Consultar placa" is a page of the sidebar, not a panel over another tab.
  return <Outlet />;
}
