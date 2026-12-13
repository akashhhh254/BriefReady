import { useEffect, type ReactElement } from 'react';
import { useLocation } from 'react-router-dom';
import { AppShell } from './AppShell.js';
import { MarketingShell } from './MarketingShell.js';

function ScrollToTop(): null {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, [pathname]);
  return null;
}

export function Layout(): ReactElement {
  const { pathname } = useLocation();
  const isWorkspace = pathname === '/app' || pathname.startsWith('/app/');

  return (
    <>
      <ScrollToTop />
      {isWorkspace ? <AppShell /> : <MarketingShell />}
    </>
  );
}
