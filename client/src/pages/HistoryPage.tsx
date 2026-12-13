import { FilePlus2, History, Search, Trash2 } from 'lucide-react';
import { useMemo, useState, type ReactElement } from 'react';
import { Link } from 'react-router-dom';
import { AnalysisList } from '../components/AnalysisList.js';
import { EmptyState } from '../components/Feedback.js';
import { PageHeader } from '../components/PageHeader.js';
import { useAnalyses } from '../context/AnalysisContext.js';
import { useDocumentTitle } from '../hooks/useDocumentTitle.js';
import { pluralize } from '../utils/format.js';

export function HistoryPage(): ReactElement {
  useDocumentTitle('Analysis history — BriefReady');
  const { records, clearAll } = useAnalyses();
  const [query, setQuery] = useState('');
  const [confirmClear, setConfirmClear] = useState(false);

  const filtered = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    if (!normalized) return records;
    return records.filter(
      (record) =>
        record.analysis.projectTitle.toLowerCase().includes(normalized) ||
        record.input.toLowerCase().includes(normalized),
    );
  }, [records, query]);

  return (
    <div className="space-y-6">
      <PageHeader
        kicker="Workspace"
        title="Analysis history"
        description="Every analysis created in this browser tab. History is session-only and is cleared when the tab closes."
        actions={
          <>
            <Link to="/app/new" className="btn-primary">
              <FilePlus2 className="h-4 w-4" aria-hidden="true" />
              New analysis
            </Link>
            {records.length > 0 ? (
              <button type="button" className="btn-danger" onClick={() => setConfirmClear(true)}>
                <Trash2 className="h-4 w-4" aria-hidden="true" />
                Clear all
              </button>
            ) : null}
          </>
        }
      />

      {confirmClear ? (
        <div
          role="alertdialog"
          aria-labelledby="clear-history-title"
          className="flex flex-col gap-3 rounded-xl border border-danger-line bg-danger-soft p-4 sm:flex-row sm:items-center sm:justify-between"
        >
          <div>
            <p id="clear-history-title" className="text-sm font-medium text-danger">
              Clear all {pluralize(records.length, 'analysis', 'analyses')}?
            </p>
            <p className="mt-1 text-xs leading-5 text-danger/80">
              This removes every result and edited brief from this browser tab. It cannot be undone.
            </p>
          </div>
          <div className="flex shrink-0 gap-2">
            <button type="button" className="btn-secondary btn-sm" onClick={() => setConfirmClear(false)}>
              Cancel
            </button>
            <button
              type="button"
              className="btn-danger btn-sm"
              onClick={() => {
                clearAll();
                setConfirmClear(false);
              }}
            >
              Clear everything
            </button>
          </div>
        </div>
      ) : null}

      {records.length === 0 ? (
        <EmptyState
          icon={History}
          title="No analyses in this session yet"
          description="Paste a client request and BriefReady will separate confirmed facts, unclear wording, and missing information — with exact evidence for every confirmed requirement."
          action={
            <div className="flex flex-col gap-2 sm:flex-row">
              <Link to="/app/new" className="btn-primary">
                <FilePlus2 className="h-4 w-4" aria-hidden="true" />
                Start an analysis
              </Link>
              <Link to="/app/new?sample=1" className="btn-secondary">
                Use the sample request
              </Link>
            </div>
          }
        />
      ) : (
        <>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="relative w-full sm:max-w-xs">
              <Search
                className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-faint"
                aria-hidden="true"
              />
              <input
                type="search"
                className="input pl-8"
                placeholder="Search history…"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                aria-label="Search analysis history"
              />
            </div>
            <p className="text-xs text-muted">
              {query
                ? `${filtered.length} of ${pluralize(records.length, 'analysis', 'analyses')}`
                : pluralize(records.length, 'analysis', 'analyses')}
            </p>
          </div>

          {filtered.length === 0 ? (
            <EmptyState
              icon={Search}
              title="No analyses match your search"
              description="Try a different project title or a phrase from the original request."
              action={
                <button type="button" className="btn-secondary" onClick={() => setQuery('')}>
                  Clear search
                </button>
              }
            />
          ) : (
            <AnalysisList records={filtered} />
          )}
        </>
      )}
    </div>
  );
}
