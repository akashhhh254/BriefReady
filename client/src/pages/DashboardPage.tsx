import {
  ArrowRight,
  FilePlus2,
  History,
  Lock,
  ScanSearch,
  Split,
} from 'lucide-react';
import type { ReactElement } from 'react';
import { Link } from 'react-router-dom';
import { AnalysisList } from '../components/AnalysisList.js';
import { EmptyState } from '../components/Feedback.js';
import { PageHeader } from '../components/PageHeader.js';
import { useAnalyses } from '../context/AnalysisContext.js';
import { useDocumentTitle } from '../hooks/useDocumentTitle.js';
import { formatRelative } from '../utils/format.js';

const workflow = [
  {
    icon: FilePlus2,
    title: 'Paste the request',
    description: 'Use the client email, message, or notes exactly as received.',
  },
  {
    icon: Split,
    title: 'Separate facts from gaps',
    description: 'Confirmed evidence stays distinct from unclear and missing details.',
  },
  {
    icon: ScanSearch,
    title: 'Prepare the brief',
    description: 'Review evidence, copy targeted questions, and edit the brief before sharing.',
  },
];

export function DashboardPage(): ReactElement {
  useDocumentTitle('Overview — BriefReady');
  const { records } = useAnalyses();

  const totals = records.reduce(
    (accumulator, record) => {
      const counts = record.validation.counts;
      accumulator.confirmed += counts.confirmed;
      accumulator.unclear += counts.unclear;
      accumulator.missing += counts.missing;
      return accumulator;
    },
    { confirmed: 0, unclear: 0, missing: 0 },
  );

  const recent = records.slice(0, 3);

  return (
    <div className="space-y-8">
      <PageHeader
        kicker="Workspace"
        title="Overview"
        description="A focused workspace for turning client requests into evidence-backed project briefs."
        actions={
          <Link to="/app/new" className="btn-primary">
            <FilePlus2 className="h-4 w-4" aria-hidden="true" />
            Create new analysis
          </Link>
        }
      />

      <section className="overflow-hidden rounded-xl border border-line bg-surface">
        <div className="grid lg:grid-cols-[1.15fr_0.85fr]">
          <div className="p-6 sm:p-8 lg:p-10">
            <p className="section-kicker">Project clarity starts here</p>
            <h2 className="mt-2 max-w-lg text-2xl font-semibold leading-tight tracking-tight text-ink sm:text-[2rem]">
              Turn unclear project requests into structured, actionable briefs.
            </h2>
            <p className="mt-3 max-w-xl text-sm leading-6 text-muted">
              BriefReady separates what the client actually stated from what is vague, conflicting,
              or missing. Every confirmed requirement carries exact evidence from the original
              request.
            </p>

            <div className="mt-6 flex flex-col gap-2 sm:flex-row">
              <Link to="/app/new" className="btn-primary">
                Create new analysis
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <Link to="/app/new?sample=1" className="btn-secondary">
                Load the sample request
              </Link>
            </div>

            <p className="mt-4 flex items-center gap-1.5 text-[11px] text-muted">
              <Lock className="h-3 w-3" aria-hidden="true" />
              No account. No database. Analyses stay in this browser tab.
            </p>
          </div>

          <div className="border-t border-line bg-surface-2/60 p-6 sm:p-8 lg:border-l lg:border-t-0 lg:p-10">
            {records.length === 0 ? (
              <>
                <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-faint">
                  How it works
                </p>
                <ol className="mt-4 space-y-4">
                  {workflow.map((item, index) => (
                    <li key={item.title} className="flex gap-3">
                      <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md border border-line bg-surface font-mono text-[10px] font-semibold text-muted">
                        {index + 1}
                      </span>
                      <div>
                        <p className="text-[13px] font-medium text-ink">{item.title}</p>
                        <p className="mt-0.5 text-xs leading-5 text-muted">{item.description}</p>
                      </div>
                    </li>
                  ))}
                </ol>
              </>
            ) : (
              <>
                <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-faint">
                  This session
                </p>
                <div className="mt-4 grid grid-cols-3 gap-2">
                  <div className="rounded-lg border border-line bg-surface px-3 py-2.5">
                    <p className="text-lg font-semibold tabular-nums text-success">
                      {totals.confirmed}
                    </p>
                    <p className="text-[10px] font-medium uppercase tracking-wide text-muted">
                      Confirmed
                    </p>
                  </div>
                  <div className="rounded-lg border border-line bg-surface px-3 py-2.5">
                    <p className="text-lg font-semibold tabular-nums text-warning">
                      {totals.unclear}
                    </p>
                    <p className="text-[10px] font-medium uppercase tracking-wide text-muted">
                      Unclear
                    </p>
                  </div>
                  <div className="rounded-lg border border-line bg-surface px-3 py-2.5">
                    <p className="text-lg font-semibold tabular-nums text-danger">
                      {totals.missing}
                    </p>
                    <p className="text-[10px] font-medium uppercase tracking-wide text-muted">
                      Missing
                    </p>
                  </div>
                </div>
                <p className="mt-3 text-xs leading-5 text-muted">
                  Across {records.length} {records.length === 1 ? 'analysis' : 'analyses'} in this
                  tab. Latest: {formatRelative(records[0]?.createdAt ?? '')}.
                </p>
                <Link
                  to="/app/history"
                  className="mt-4 inline-flex items-center gap-1 text-xs font-medium text-accent-ink hover:underline"
                >
                  View analysis history
                  <ArrowRight className="h-3 w-3" aria-hidden="true" />
                </Link>
              </>
            )}
          </div>
        </div>
      </section>

      {records.length > 0 ? (
        <section aria-labelledby="recent-heading">
          <div className="mb-3 flex items-end justify-between gap-3">
            <div>
              <h2 id="recent-heading" className="text-[15px] font-semibold text-ink">
                Recent analyses
              </h2>
              <p className="mt-0.5 text-xs text-muted">
                Stored in this browser tab only.
              </p>
            </div>
            <Link to="/app/history" className="link text-xs">
              View all
            </Link>
          </div>
          <AnalysisList records={recent} />
        </section>
      ) : (
        <EmptyState
          icon={History}
          title="No analyses in this session yet"
          description="Start with your own request or load the sample to see how confirmed, unclear, and missing information are separated — with exact evidence for every confirmed requirement."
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
      )}

      <section className="grid gap-4 border-t border-line pt-6 sm:grid-cols-3">
        <div>
          <p className="flex items-center gap-2 text-[13px] font-medium text-ink">
            <span className="dot bg-success" aria-hidden="true" />
            Confirmed
          </p>
          <p className="mt-1 text-xs leading-5 text-muted">
            Explicitly stated, with a verified quotation from the request.
          </p>
        </div>
        <div>
          <p className="flex items-center gap-2 text-[13px] font-medium text-ink">
            <span className="dot bg-warning" aria-hidden="true" />
            Unclear
          </p>
          <p className="mt-1 text-xs leading-5 text-muted">
            Mentioned but subjective, vague, or conflicting. Needs a focused question.
          </p>
        </div>
        <div>
          <p className="flex items-center gap-2 text-[13px] font-medium text-ink">
            <span className="dot bg-danger" aria-hidden="true" />
            Missing
          </p>
          <p className="mt-1 text-xs leading-5 text-muted">
            Necessary information that is absent and must not be assumed.
          </p>
        </div>
      </section>
    </div>
  );
}
