import {
  ArrowLeft,
  ArrowRight,
  Check,
  ClipboardCopy,
  Download,
  FilePlus2,
  FileText,
  Filter,
  ListChecks,
  PackageCheck,
  PenLine,
  Search,
  ShieldAlert,
  Sparkles,
} from 'lucide-react';
import { useMemo, useState, type ReactElement } from 'react';
import { Link, useParams } from 'react-router-dom';
import { DeliverableStatusBadge, PriorityBadge } from '../components/Badges.js';
import { EmptyState, InfoNote } from '../components/Feedback.js';
import { PageHeader } from '../components/PageHeader.js';
import { RequirementCard } from '../components/RequirementCard.js';
import { useAnalyses } from '../context/AnalysisContext.js';
import { useCopy } from '../hooks/useCopy.js';
import { useDocumentTitle } from '../hooks/useDocumentTitle.js';
import type {
  Category,
  ClientQuestion,
  Priority,
  RequirementSort,
} from '../types/analysis.js';
import { REPORT_SECTION_TITLES } from '../types/report.js';
import { buildBriefDraft, buildBriefMarkdown } from '../utils/brief.js';
import { cn } from '../utils/cn.js';
import { formatDateTime, pluralize } from '../utils/format.js';

const categoryOrder: Record<Category, number> = { confirmed: 0, unclear: 1, missing: 2 };
const priorityOrder: Record<Priority, number> = { high: 0, medium: 1, low: 2 };
const confidenceOrder = { high: 0, medium: 1, low: 2 } as const;

const categoryTone: Record<Category, { dot: string; text: string; label: string }> = {
  confirmed: { dot: 'bg-success', text: 'text-success', label: 'Confirmed' },
  unclear: { dot: 'bg-warning', text: 'text-warning', label: 'Unclear' },
  missing: { dot: 'bg-danger', text: 'text-danger', label: 'Missing' },
};

function QuestionItem({
  question,
  index,
  relatedTitle,
}: {
  question: ClientQuestion;
  index: number;
  relatedTitle: string;
}): ReactElement {
  const { copied, copy, error } = useCopy();

  return (
    <li className="group flex items-start gap-3 px-4 py-4 sm:px-5">
      <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded border border-line bg-surface-2 font-mono text-[10px] font-semibold text-muted">
        {index + 1}
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-[13px] font-medium leading-6 text-ink">{question.question}</p>
        <p className="mt-1 text-[11px] leading-5 text-muted">{question.reason}</p>
        <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1">
          <PriorityBadge priority={question.priority} />
          <span className="text-[11px] text-faint">
            Re: {relatedTitle}
          </span>
          <button
            type="button"
            className="inline-flex items-center gap-1 py-1 text-[11px] font-medium text-muted transition-colors hover:text-ink"
            onClick={() => void copy(question.question)}
            aria-label={`Copy question ${index + 1}`}
          >
            {copied ? (
              <>
                <Check className="h-3 w-3" aria-hidden="true" />
                Copied
              </>
            ) : (
              <>
                <ClipboardCopy className="h-3 w-3" aria-hidden="true" />
                Copy question
              </>
            )}
          </button>
        </div>
        {error ? <p className="mt-1 text-[11px] text-danger">{error}</p> : null}
      </div>
    </li>
  );
}

export function ResultsPage(): ReactElement {
  useDocumentTitle('Analysis results — BriefReady');
  const { id } = useParams<{ id: string }>();
  const { getRecord } = useAnalyses();
  const record = id ? getRecord(id) : undefined;
  const [category, setCategory] = useState<'all' | Category>('all');
  const [priority, setPriority] = useState<'all' | Priority>('all');
  const [query, setQuery] = useState('');
  const [sort, setSort] = useState<RequirementSort>('priority');
  const { copied, copy, error: copyError } = useCopy();
  const { copied: briefCopied, copy: copyBrief, error: briefCopyError } = useCopy();
  const {
    copied: questionsCopied,
    copy: copyBriefQuestions,
    error: questionsCopyError,
  } = useCopy();

  const filteredRequirements = useMemo(() => {
    if (!record) return [];
    const normalizedQuery = query.trim().toLowerCase();
    const list = record.analysis.requirements.filter((requirement) => {
      if (category !== 'all' && requirement.category !== category) return false;
      if (priority !== 'all' && requirement.priority !== priority) return false;
      if (!normalizedQuery) return true;
      return (
        requirement.title.toLowerCase().includes(normalizedQuery) ||
        requirement.description.toLowerCase().includes(normalizedQuery) ||
        (requirement.evidence ?? '').toLowerCase().includes(normalizedQuery)
      );
    });

    return [...list].sort((a, b) => {
      if (sort === 'confidence') {
        const aRank = a.confidence ? confidenceOrder[a.confidence] : 3;
        const bRank = b.confidence ? confidenceOrder[b.confidence] : 3;
        if (aRank !== bRank) return aRank - bRank;
      }
      if (sort === 'priority') {
        if (a.category !== b.category) return categoryOrder[a.category] - categoryOrder[b.category];
        if (a.priority !== b.priority) return priorityOrder[a.priority] - priorityOrder[b.priority];
      }
      return 0;
    });
  }, [record, category, priority, query, sort]);

  if (!record) {
    return (
      <div className="mx-auto max-w-2xl py-8">
        <EmptyState
          icon={Sparkles}
          title="This analysis is not in the current session"
          description="Recent analyses are stored only in this browser tab. If the tab was closed or the analysis was deleted, run the request again."
          action={
            <div className="flex flex-col gap-2 sm:flex-row">
              <Link to="/app/new" className="btn-primary">
                <FilePlus2 className="h-4 w-4" aria-hidden="true" />
                New analysis
              </Link>
              <Link to="/app" className="btn-secondary">
                Back to overview
              </Link>
            </div>
          }
        />
      </div>
    );
  }

  const { analysis, validation, meta } = record;
  const counts = validation.counts;
  const confirmedDeliverables = analysis.deliverables.filter(
    (deliverable) => deliverable.status === 'confirmed',
  );
  const proposedDeliverables = analysis.deliverables.filter(
    (deliverable) => deliverable.status === 'proposed',
  );
  const requirementTitleById = new Map(
    analysis.requirements.map((requirement) => [requirement.id, requirement.title]),
  );
  const sortedQuestions = [...analysis.clientQuestions].sort(
    (a, b) => priorityOrder[a.priority] - priorityOrder[b.priority],
  );
  const draft = record.briefDraft ?? buildBriefDraft(analysis);

  const summaryText = [
    `${analysis.projectTitle}`,
    '',
    analysis.projectOverview,
    '',
    'CONFIRMED REQUIREMENTS',
    ...analysis.requirements
      .filter((requirement) => requirement.category === 'confirmed')
      .map(
        (requirement) =>
          `- ${requirement.title} (${requirement.priority} priority)\n  Evidence: "${requirement.evidence ?? ''}"`,
      ),
    '',
    'UNCLEAR REQUIREMENTS',
    ...analysis.requirements
      .filter((requirement) => requirement.category === 'unclear')
      .map((requirement) => `- ${requirement.title} (${requirement.priority} priority)`),
    '',
    'MISSING INFORMATION',
    ...analysis.requirements
      .filter((requirement) => requirement.category === 'missing')
      .map((requirement) => `- ${requirement.title} (${requirement.priority} priority)`),
    '',
    'CLIENT QUESTIONS',
    ...analysis.clientQuestions.map((question) => `- [${question.priority}] ${question.question}`),
  ].join('\n');

  const questionsText = sortedQuestions
    .map((question, index) => `${index + 1}. ${question.question}`)
    .join('\n');

  const downloadBrief = (): void => {
    const markdown = buildBriefMarkdown(draft);
    const blob = new Blob([markdown], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = `${analysis.projectTitle.replace(/[^a-z0-9]+/gi, '-').toLowerCase()}.md`;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <div>
        <Link
          to="/app"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-muted transition-colors hover:text-ink"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          Back to overview
        </Link>
      </div>

      <PageHeader
        kicker="Analysis results"
        title={analysis.projectTitle}
        description={analysis.projectOverview}
        actions={
          <>
            <button
              type="button"
              className="btn-secondary"
              onClick={() => void copy(summaryText)}
              title="Copy a plain-text summary of this analysis"
            >
              {copied ? (
                <>
                  <Check className="h-4 w-4" aria-hidden="true" />
                  Copied
                </>
              ) : (
                <>
                  <ClipboardCopy className="h-4 w-4" aria-hidden="true" />
                  Copy summary
                </>
              )}
            </button>
            <Link to={`/app/report/${record.id}`} className="btn-primary">
              <FileText className="h-4 w-4" aria-hidden="true" />
              Open project report
            </Link>
          </>
        }
      >
        <div className="mt-4 flex flex-wrap items-center gap-2 text-[11px] text-muted">
          <span className="badge border-line bg-surface-2 text-muted">
            {meta.mode === 'ai' ? `AI · ${meta.provider}` : 'Local rules mode'}
          </span>
          <span className="badge border-line bg-surface text-muted">
            {formatDateTime(meta.generatedAt)}
          </span>
          <span className="badge border-line bg-surface font-mono text-muted">{meta.model}</span>
          <span className="badge border-line bg-surface text-muted">
            {validation.evidence.verified} verified quotations
          </span>
        </div>
      </PageHeader>

      {copyError ? (
        <p className="text-xs text-danger" role="alert">
          {copyError}
        </p>
      ) : null}

      <InfoNote>
        <strong className="font-medium text-ink">{meta.disclaimer}</strong>{' '}
        {validation.warnings.length > 0
          ? 'Validation corrections are listed below.'
          : 'No evidence was rejected in this analysis.'}
      </InfoNote>

      {validation.warnings.length > 0 ? (
        <div className="rounded-xl border border-warning-line bg-warning-soft p-4">
          <h2 className="flex items-center gap-2 text-[13px] font-medium text-warning">
            <ShieldAlert className="h-4 w-4" aria-hidden="true" />
            Validation corrections ({validation.warnings.length})
          </h2>
          <ul className="mt-2 space-y-1.5 text-xs leading-5 text-warning">
            {validation.warnings.map((warning) => (
              <li key={warning} className="flex gap-2">
                <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-warning" aria-hidden="true" />
                {warning}
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      <section className="grid grid-cols-2 gap-2 lg:grid-cols-4" aria-label="Analysis summary">
        {(['confirmed', 'unclear', 'missing'] as const).map((key) => {
          const tone = categoryTone[key];
          return (
            <button
              key={key}
              type="button"
              onClick={() => setCategory(category === key ? 'all' : key)}
              aria-pressed={category === key}
              className={cn(
                'rounded-xl border bg-surface p-4 text-left transition-colors',
                category === key ? 'border-ink/25 ring-1 ring-ink/10' : 'border-line hover:border-line-strong',
              )}
            >
              <p className="flex items-center gap-1.5 text-[11px] font-medium text-muted">
                <span className={cn('dot', tone.dot)} aria-hidden="true" />
                {tone.label}
              </p>
              <p className={cn('mt-1.5 text-xl font-semibold tabular-nums', tone.text)}>
                {counts[key]}
              </p>
              <p className="mt-0.5 text-[10px] text-faint">
                {key === 'confirmed'
                  ? 'with verified evidence'
                  : key === 'unclear'
                    ? 'need clarification'
                    : 'absent from request'}
              </p>
            </button>
          );
        })}
        <div className="rounded-xl border border-line bg-surface p-4">
          <p className="flex items-center gap-1.5 text-[11px] font-medium text-muted">
            <ListChecks className="h-3 w-3" aria-hidden="true" />
            Client questions
          </p>
          <p className="mt-1.5 text-xl font-semibold tabular-nums text-ink">
            {analysis.clientQuestions.length}
          </p>
          <p className="mt-0.5 text-[10px] text-faint">
            {validation.priorities.high} high priority
          </p>
        </div>
      </section>

      <section aria-labelledby="requirements-heading">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <h2 id="requirements-heading" className="text-[15px] font-semibold text-ink">
              Requirements
            </h2>
            <p className="mt-1 text-xs text-muted">
              Every confirmed item quotes exact evidence. Missing items never carry evidence or
              confidence.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search
                className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-faint"
                aria-hidden="true"
              />
              <input
                type="search"
                className="input !w-56 !py-1.5 !pl-8 !text-xs"
                placeholder="Search requirements…"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                aria-label="Search requirements"
              />
            </div>
            <select
              className="input !w-auto !py-1.5 !text-xs"
              value={sort}
              onChange={(event) => setSort(event.target.value as RequirementSort)}
              aria-label="Sort requirements"
            >
              <option value="priority">Category and priority</option>
              <option value="confidence">Confidence</option>
              <option value="original">Original order</option>
            </select>
          </div>
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-1.5">
          <span className="mr-1 flex items-center gap-1 text-[11px] font-medium text-muted">
            <Filter className="h-3 w-3" aria-hidden="true" />
            Filters
          </span>
          {(
            [
              ['all', 'All', analysis.requirements.length],
              ['confirmed', 'Confirmed', counts.confirmed],
              ['unclear', 'Unclear', counts.unclear],
              ['missing', 'Missing', counts.missing],
            ] as const
          ).map(([value, label, count]) => (
            <button
              key={value}
              type="button"
              aria-pressed={category === value}
              onClick={() => setCategory(value)}
              className={cn(
                'badge min-h-[1.75rem] px-2 transition-colors',
                category === value
                  ? 'border-ink bg-ink text-canvas'
                  : 'border-line bg-surface text-muted hover:border-line-strong hover:text-ink',
              )}
            >
              {label} · {count}
            </button>
          ))}
          <span className="mx-1 hidden h-4 w-px bg-line sm:block" aria-hidden="true" />
          {(
            [
              ['all', 'Any priority'],
              ['high', 'High'],
              ['medium', 'Medium'],
              ['low', 'Low'],
            ] as const
          ).map(([value, label]) => (
            <button
              key={value}
              type="button"
              aria-pressed={priority === value}
              onClick={() => setPriority(value)}
              className={cn(
                'badge min-h-[1.75rem] px-2 transition-colors',
                priority === value
                  ? 'border-ink bg-ink text-canvas'
                  : 'border-line bg-surface text-muted hover:border-line-strong hover:text-ink',
              )}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="mt-4 space-y-3">
          {filteredRequirements.length === 0 ? (
            <EmptyState
              icon={Search}
              title="No requirements match these filters"
              description="Try clearing the search or choosing a different category and priority."
              action={
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={() => {
                    setCategory('all');
                    setPriority('all');
                    setQuery('');
                  }}
                >
                  Reset filters
                </button>
              }
            />
          ) : (
            filteredRequirements.map((requirement) => (
              <RequirementCard key={requirement.id} requirement={requirement} />
            ))
          )}
        </div>
      </section>

      <div className="grid gap-6 lg:grid-cols-[1.1fr_0.9fr] lg:items-start">
        <section className="overflow-hidden rounded-xl border border-line bg-surface" aria-labelledby="questions-heading">
          <div className="flex flex-wrap items-start justify-between gap-3 border-b border-line px-4 py-3.5 sm:px-5">
            <div>
              <h2 id="questions-heading" className="text-[15px] font-semibold text-ink">
                Client questions
              </h2>
              <p className="mt-0.5 text-xs text-muted">
                Specific, deduplicated, and sorted by blocking priority.
              </p>
            </div>
            <button
              type="button"
              className="btn-secondary btn-sm"
              onClick={() => void copyBriefQuestions(questionsText)}
              disabled={analysis.clientQuestions.length === 0}
            >
              {questionsCopied ? (
                <>
                  <Check className="h-3.5 w-3.5" aria-hidden="true" />
                  Copied
                </>
              ) : (
                <>
                  <ClipboardCopy className="h-3.5 w-3.5" aria-hidden="true" />
                  Copy all
                </>
              )}
            </button>
          </div>

          {questionsCopyError ? (
            <p className="border-b border-line px-4 py-2 text-[11px] text-danger sm:px-5" role="alert">
              {questionsCopyError}
            </p>
          ) : null}

          {analysis.clientQuestions.length === 0 ? (
            <p className="px-4 py-6 text-sm text-muted sm:px-5">
              No open questions were detected. Review the request manually before treating the brief
              as final.
            </p>
          ) : (
            <ol className="divide-y divide-line">
              {sortedQuestions.map((question, index) => (
                <QuestionItem
                  key={question.id}
                  question={question}
                  index={index}
                  relatedTitle={
                    requirementTitleById.get(question.relatedRequirementId) ??
                    'Unknown requirement'
                  }
                />
              ))}
            </ol>
          )}
        </section>

        <section className="rounded-xl border border-line bg-surface" aria-labelledby="deliverables-heading">
          <div className="flex items-start justify-between gap-3 border-b border-line px-4 py-3.5 sm:px-5">
            <div>
              <h2 id="deliverables-heading" className="text-[15px] font-semibold text-ink">
                Deliverables
              </h2>
              <p className="mt-0.5 text-xs text-muted">
                Confirmed deliverables trace to verified requirements. Everything else is proposed.
              </p>
            </div>
            <PackageCheck className="h-4 w-4 shrink-0 text-muted" aria-hidden="true" />
          </div>

          <div className="space-y-2.5 p-4 sm:p-5">
            {analysis.deliverables.length === 0 ? (
              <p className="text-sm text-muted">
                No deliverables were generated. Add them in the editable brief once scope is agreed.
              </p>
            ) : (
              analysis.deliverables.map((deliverable) => (
                <div key={deliverable.id} className="rounded-lg border border-line p-3">
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="text-[13px] font-medium text-ink">{deliverable.title}</h3>
                    <PriorityBadge priority={deliverable.priority} />
                  </div>
                  <p className="mt-1 text-[11px] leading-5 text-muted">{deliverable.description}</p>
                  <div className="mt-2 flex flex-wrap items-center gap-2">
                    <DeliverableStatusBadge status={deliverable.status} />
                    <span className="text-[10px] text-faint">
                      {deliverable.sourceRequirementId
                        ? `Source: ${requirementTitleById.get(deliverable.sourceRequirementId) ?? 'unknown'}`
                        : 'No confirmed source'}
                    </span>
                  </div>
                </div>
              ))
            )}
          </div>

          <div className="flex items-center justify-between border-t border-line bg-surface-2/60 px-4 py-2.5 text-[11px] sm:px-5">
            <span className="text-muted">
              {confirmedDeliverables.length} confirmed · {proposedDeliverables.length} proposed
            </span>
            <Link to={`/app/brief/${record.id}`} className="link">
              Review in brief
            </Link>
          </div>
        </section>
      </div>

      <section
        className="overflow-hidden rounded-xl border border-line bg-surface"
        aria-labelledby="report-heading"
      >
        <div className="flex flex-col gap-4 border-b border-line px-5 py-5 sm:px-6 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <p className="section-kicker">Client-ready document</p>
            <h2 id="report-heading" className="mt-1.5 text-lg font-semibold text-ink">
              The 20-section project report
            </h2>
            <p className="mt-1 max-w-2xl text-sm leading-6 text-muted">
              An A4 consultancy report built from this analysis — editable in place, with real PDF,
              DOCX, print, and Markdown exports. Requirements stay separated into confirmed,
              missing, and assumed so nothing is presented as agreed scope by accident.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link to={`/app/brief/${record.id}`} className="btn-secondary">
              <PenLine className="h-4 w-4" aria-hidden="true" />
              Edit brief
            </Link>
            <Link to={`/app/report/${record.id}`} className="btn-primary">
              Open report editor
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        </div>
        <ol className="grid grid-cols-1 gap-x-6 gap-y-1.5 px-5 py-4 sm:grid-cols-2 sm:px-6 lg:grid-cols-4">
          {REPORT_SECTION_TITLES.map((title, index) => (
            <li
              key={title}
              className="flex items-baseline gap-2 border-b border-line-soft py-1.5 text-[11px] text-muted last:border-b-0"
            >
              <span className="w-5 shrink-0 text-right font-mono text-[10px] tabular-nums text-faint">
                {String(index + 1).padStart(2, '0')}
              </span>
              <span className="leading-4">{title}</span>
            </li>
          ))}
        </ol>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 border-t border-line bg-surface-2/60 px-5 py-2.5 text-[11px] text-muted sm:px-6">
          <span>A4 · 210 × 297 mm</span>
          <span>Real PDF &amp; editable DOCX</span>
          <span>Editable before export</span>
          <span>Works fully in local rules mode</span>
        </div>
      </section>

      <section className="rounded-xl border border-line bg-surface p-5 sm:p-6">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <p className="section-kicker">Next step</p>
            <h2 className="mt-1.5 text-lg font-semibold text-ink">Prepare the project brief</h2>
            <p className="mt-1 max-w-xl text-sm leading-6 text-muted">
              Review every section, resolve open questions, check off deliverables, and export a
              brief that never presents unresolved items as agreed scope.
            </p>
            <p className="mt-2 text-[11px] text-faint">
              {pluralize(draft.deliverables.length, 'deliverable')} ·{' '}
              {pluralize(draft.unresolvedQuestions.length, 'open question')} ·{' '}
              {draft.assumptions.length === 0
                ? 'no assumptions'
                : pluralize(draft.assumptions.length, 'assumption')}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              className="btn-secondary"
              onClick={() => void copyBrief(buildBriefMarkdown(draft))}
            >
              {briefCopied ? (
                <>
                  <Check className="h-4 w-4" aria-hidden="true" />
                  Copied
                </>
              ) : (
                <>
                  <ClipboardCopy className="h-4 w-4" aria-hidden="true" />
                  Copy brief
                </>
              )}
            </button>
            <button type="button" className="btn-secondary" onClick={downloadBrief}>
              <Download className="h-4 w-4" aria-hidden="true" />
              Download .md
            </button>
            <Link to={`/app/brief/${record.id}`} className="btn-primary">
              Open brief editor
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        </div>
        {briefCopyError ? (
          <p className="mt-3 text-xs text-danger" role="alert">
            {briefCopyError}
          </p>
        ) : null}
      </section>

      <div className="flex flex-col items-center justify-between gap-3 border-t border-line pt-6 sm:flex-row">
        <p className="text-xs text-muted">
          Each analysis is independent and stored only in this browser tab.
        </p>
        <Link to="/app/new" className="btn-secondary btn-sm">
          <FilePlus2 className="h-3.5 w-3.5" aria-hidden="true" />
          New analysis
        </Link>
      </div>
    </div>
  );
}
