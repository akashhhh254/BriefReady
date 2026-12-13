import { ArrowUpRight, ListChecks, Trash2 } from 'lucide-react';
import { useState, type ReactElement } from 'react';
import { Link } from 'react-router-dom';
import { useAnalyses } from '../context/AnalysisContext.js';
import type { AnalysisRecord } from '../types/analysis.js';
import { cn } from '../utils/cn.js';
import { formatRelative, pluralize } from '../utils/format.js';

function ModePill({ record }: { record: AnalysisRecord }): ReactElement {
  const ai = record.meta.mode === 'ai';
  return (
    <span className="badge border-line bg-surface-2 text-muted">
      {ai ? record.meta.provider : 'Local rules'}
    </span>
  );
}

export function AnalysisList({ records }: { records: AnalysisRecord[] }): ReactElement {
  const { removeRecord } = useAnalyses();
  const [pendingDelete, setPendingDelete] = useState<string | null>(null);

  return (
    <ul className="divide-y divide-line overflow-hidden rounded-xl border border-line bg-surface">
      {records.map((record) => {
        const counts = record.validation.counts;
        const isPending = pendingDelete === record.id;
        return (
          <li key={record.id} className="flex flex-col gap-4 p-4 sm:p-5 lg:flex-row lg:items-center lg:justify-between">
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <Link
                  to={`/app/results/${record.id}`}
                  className="truncate text-sm font-semibold text-ink transition-colors hover:text-accent-ink"
                >
                  {record.analysis.projectTitle}
                </Link>
                <ModePill record={record} />
                {record.briefDraft ? (
                  <span className="badge border-accent/25 bg-accent-soft text-accent-ink">
                    <ListChecks className="h-3 w-3" aria-hidden="true" />
                    Brief saved
                  </span>
                ) : null}
                {record.reportDraft ? (
                  <span className="badge border-accent/25 bg-accent-soft text-accent-ink">
                    Report edited
                  </span>
                ) : null}
              </div>

              <p className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-muted">
                <span>{formatRelative(record.createdAt)}</span>
                <span className="inline-flex items-center gap-1">
                  <span className="dot bg-success" aria-hidden="true" />
                  {counts.confirmed} confirmed
                </span>
                <span className="inline-flex items-center gap-1">
                  <span className="dot bg-warning" aria-hidden="true" />
                  {counts.unclear} unclear
                </span>
                <span className="inline-flex items-center gap-1">
                  <span className="dot bg-danger" aria-hidden="true" />
                  {counts.missing} missing
                </span>
                <span>{pluralize(record.analysis.clientQuestions.length, 'question')}</span>
              </p>

              <p className="mt-2 line-clamp-1 text-xs leading-5 text-muted">{record.input}</p>
            </div>

            <div className="flex shrink-0 flex-wrap items-center gap-1.5">
              <Link to={`/app/results/${record.id}`} className="btn-secondary btn-sm">
                View results
              </Link>
              <Link to={`/app/brief/${record.id}`} className="btn-ghost btn-sm">
                Brief
                <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
              </Link>
              <Link to={`/app/report/${record.id}`} className="btn-ghost btn-sm">
                Report
                <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
              </Link>
              {isPending ? (
                <span className="inline-flex items-center gap-1">
                  <button
                    type="button"
                    className={cn('btn-danger btn-sm')}
                    onClick={() => {
                      removeRecord(record.id);
                      setPendingDelete(null);
                    }}
                  >
                    Confirm delete
                  </button>
                  <button
                    type="button"
                    className="btn-ghost btn-sm"
                    onClick={() => setPendingDelete(null)}
                  >
                    Cancel
                  </button>
                </span>
              ) : (
                <button
                  type="button"
                  className="btn-ghost h-8 w-8 p-0"
                  aria-label={`Delete analysis: ${record.analysis.projectTitle}`}
                  title="Delete this analysis"
                  onClick={() => setPendingDelete(record.id)}
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              )}
            </div>
          </li>
        );
      })}
    </ul>
  );
}
