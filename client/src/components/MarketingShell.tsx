import { ArrowRight } from 'lucide-react';
import type { ReactElement } from 'react';
import { Link, Outlet } from 'react-router-dom';
import { Logo } from './Logo.js';
import { ThemeToggle } from './ThemeToggle.js';

export function MarketingShell(): ReactElement {
  return (
    <div className="flex min-h-screen flex-col bg-canvas">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-[60] focus:rounded-lg focus:bg-ink focus:px-4 focus:py-2 focus:text-sm focus:font-medium focus:text-canvas"
      >
        Skip to content
      </a>

      <header className="print-hidden sticky top-0 z-40 border-b border-line bg-canvas/85 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          <Logo />
          <nav className="hidden items-center gap-6 md:flex" aria-label="Marketing navigation">
            <a
              href="#how-it-works"
              className="text-[13px] font-medium text-muted transition-colors hover:text-ink"
            >
              How it works
            </a>
            <a
              href="#evidence"
              className="text-[13px] font-medium text-muted transition-colors hover:text-ink"
            >
              Evidence rule
            </a>
          </nav>
          <div className="flex items-center gap-1.5">
            <ThemeToggle />
            <Link to="/app/new" className="btn-primary btn-sm ml-1">
              Open analyzer
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </header>

      <main id="main-content" className="flex-1">
        <Outlet />
      </main>

      <footer className="print-hidden border-t border-line bg-surface">
        <div className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-8 sm:px-6 md:flex-row md:items-end md:justify-between lg:px-8">
          <div>
            <Logo />
            <p className="mt-3 max-w-sm text-xs leading-5 text-muted">
              Confirmed facts stay separate from unclear and missing information, so nothing is
              agreed by assumption.
            </p>
          </div>
          <div className="flex flex-col gap-1.5 text-xs text-muted md:items-end">
            <Link to="/app" className="font-medium text-ink hover:underline">
              Open workspace
            </Link>
            <span>Session-only history. No account or server database.</span>
            <span className="text-faint">BriefReady v1.0</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
