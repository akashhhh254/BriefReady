import { ChevronDown, Quote } from 'lucide-react';
import { useId, useState, type ReactElement } from 'react';
import type { Requirement } from '../types/analysis.js';
import { cn } from '../utils/cn.js';
import {
  CategoryBadge,
  ConfidenceBadge,
  EvidenceBadge,
  PriorityBadge,
} from './Badges.js';

const accentByCategory: Record<Requirement['category'], string> = {
  confirmed: 'bg-success',
  unclear: 'bg-warning',
  missing: 'bg-danger',
};

const quoteLabelByCategory: Record<Requirement['category'], string> = {
  confirmed: 'Exact evidence from the request',
  unclear: 'Passage that needs clarification',
  missing: 'No supporting passage',
};

export function RequirementCard({ requirement }: { requirement: Requirement }): ReactElement {
  const [open, setOpen] = useState(false);
  const panelId = useId();

  return (
    <article className="group relative overflow-hidden rounded-xl border border-line bg-surface p-4 transition-colors hover:border-line-strong sm:p-5">
      <span
        className={cn('absolute inset-y-0 left-0 w-[3px]', accentByCategory[requirement.category])}
        aria-hidden="true"
      />

      <div className="flex flex-wrap items-start justify-between gap-3 pl-1">
        <div className="min-w-0 flex-1">
          <h3 className="text-sm font-semibold leading-6 text-ink">{requirement.title}</h3>
          <p className="mt-1 text-[13px] leading-6 text-muted">{requirement.description}</p>
        </div>
        <CategoryBadge category={requirement.category} />
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1.5 pl-1">
        <PriorityBadge priority={requirement.priority} />
        <ConfidenceBadge confidence={requirement.confidence} />
        <EvidenceBadge status={requirement.evidenceStatus} />
        {requirement.flags?.map((flag) => (
          <span
            key={flag}
            className="rounded border border-line bg-surface-2 px-1.5 py-0.5 font-mono text-[10px] text-faint"
          >
            {flag}
          </span>
        ))}
      </div>

      {requirement.evidence ? (
        <figure className="mt-4 rounded-lg border border-line bg-surface-2/70 px-3.5 py-3 pl-1">
          <figcaption className="flex items-center gap-1.5 text-[10px] font-medium uppercase tracking-[0.14em] text-faint">
            <Quote className="h-3 w-3" aria-hidden="true" />
            {quoteLabelByCategory[requirement.category]}
          </figcaption>
          <blockquote className="mt-1.5 border-l-2 border-line-strong pl-3 text-[13px] leading-6 text-ink">
            “{requirement.evidence}”
          </blockquote>
        </figure>
      ) : null}

      <div className="mt-3 pl-1">
        <button
          type="button"
          onClick={() => setOpen((value) => !value)}
          className="inline-flex items-center gap-1 rounded py-1 text-[11px] font-medium text-muted transition-colors hover:text-ink"
          aria-expanded={open}
          aria-controls={panelId}
        >
          Why this classification?
          <ChevronDown
            className={cn('h-3.5 w-3.5 transition-transform', open && 'rotate-180')}
            aria-hidden="true"
          />
        </button>
        {open ? (
          <div
            id={panelId}
            className="mt-2 rounded-lg border border-line bg-surface-2 p-3 text-xs leading-5 text-muted animate-fade-in"
          >
            <p>{requirement.reason}</p>
            {requirement.category === 'missing' ? (
              <p className="mt-1.5 font-medium text-ink">
                No evidence is shown because this information does not appear in the request.
              </p>
            ) : null}
            {requirement.evidenceStatus === 'unverified' ? (
              <p className="mt-1.5 font-medium text-ink">
                The submitted quotation could not be found in the original request, so this item was
                downgraded to unclear.
              </p>
            ) : null}
          </div>
        ) : null}
      </div>
    </article>
  );
}
