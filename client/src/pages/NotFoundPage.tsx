import { Compass, FilePlus2, Home } from 'lucide-react';
import type { ReactElement } from 'react';
import { Link } from 'react-router-dom';
import { useDocumentTitle } from '../hooks/useDocumentTitle.js';

export function NotFoundPage(): ReactElement {
  useDocumentTitle('Page not found — BriefReady');
  return (
    <div className="mx-auto flex max-w-2xl flex-col items-center px-4 py-20 text-center sm:px-6 sm:py-24">
      <span className="flex h-12 w-12 items-center justify-center rounded-xl border border-line bg-surface-2 text-muted">
        <Compass className="h-6 w-6" aria-hidden="true" />
      </span>
      <p className="mt-5 font-mono text-[11px] font-semibold uppercase tracking-[0.2em] text-faint">
        404
      </p>
      <h1 className="mt-2 text-2xl font-semibold tracking-tight text-ink sm:text-3xl">
        This page is not in the brief.
      </h1>
      <p className="mt-3 max-w-md text-sm leading-6 text-muted">
        The link may be broken, or the analysis was removed from this browser tab. Start a new
        analysis or return to the overview.
      </p>
      <div className="mt-6 flex flex-col gap-2 sm:flex-row">
        <Link to="/app/new" className="btn-primary">
          <FilePlus2 className="h-4 w-4" aria-hidden="true" />
          New analysis
        </Link>
        <Link to="/app" className="btn-secondary">
          <Home className="h-4 w-4" aria-hidden="true" />
          Back to overview
        </Link>
      </div>
    </div>
  );
}
