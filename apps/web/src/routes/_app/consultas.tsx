// Consultas (v14 "Consultar placa"): a page of the shell, only while lookups are on.
import { createFileRoute, Navigate, Outlet } from '@tanstack/react-router';
import { useAppModel } from '../../lib/model.ts';

export const Route = createFileRoute('/_app/consultas')({
  // Only the mode goes in the URL: a plate there would reach PostHog and Sentry (LGPD). See ui-store pendingPlate.
  validateSearch: (s: Record<string, unknown>): { modo?: 'outro' | 'meu' } =>
    s.modo === 'meu' || s.modo === 'outro' ? { modo: s.modo } : {},
  component: ConsultasLayout,
});

function ConsultasLayout() {
  const { lookupsOn, loaded } = useAppModel();
  // Wait for the flags: a link opened before they load must not bounce to the panel.
  if (loaded && !lookupsOn) return <Navigate to="/" replace />;
  // v14: "Consultar placa" is a page of the sidebar, not a panel over another tab.
  return <Outlet />;
}
