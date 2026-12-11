import { useEffect, type ReactNode } from 'react';
import { useUi, type Tab } from '../lib/ui-store.ts';

/** Remembers the last tab, so the side menu keeps it marked on pages outside the tabs. */
export function TabRoute({ tab, children }: { tab: Tab; children: ReactNode }) {
  useEffect(() => {
    if (useUi.getState().lastTab !== tab) useUi.setState({ lastTab: tab });
  }, [tab]);
  return <>{children}</>;
}
