import {
  AlertTriangle,
  CheckCircle2,
  CircleDashed,
  HelpCircle,
  MinusCircle,
} from 'lucide-react';
import type { ReactElement } from 'react';
import type {
  Category,
  Confidence,
  Deliverable,
  EvidenceStatus,
  Priority,
} from '../types/analysis.js';
import { cn } from '../utils/cn.js';

const categoryStyles: Record<Category, string> = {
  confirmed: 'border-success-line bg-success-soft text-success',
  unclear: 'border-warning-line bg-warning-soft text-warning',
  missing: 'border-danger-line bg-danger-soft text-danger',
};

const categoryLabel: Record<Category, string> = {
  confirmed: 'Confirmed',
  unclear: 'Unclear',
  missing: 'Missing',
};

const priorityStyles: Record<Priority, string> = {
  high: 'text-danger',
  medium: 'text-warning',
  low: 'text-muted',
};

const priorityDot: Record<Priority, string> = {
  high: 'bg-danger',
  medium: 'bg-warning',
  low: 'bg-faint',
};

const priorityLabel: Record<Priority, string> = {
  high: 'High',
  medium: 'Medium',
  low: 'Low',
};

const confidenceLabel: Record<Confidence, string> = {
  high: 'High',
  medium: 'Medium',
  low: 'Low',
};

const confidenceDot: Record<Confidence, string> = {
  high: 'bg-success',
  medium: 'bg-warning',
  low: 'bg-danger',
};

export function CategoryBadge({ category }: { category: Category }): ReactElement {
  const Icon = category === 'confirmed' ? CheckCircle2 : category === 'unclear' ? HelpCircle : CircleDashed;
  return (
    <span className={cn('badge', categoryStyles[category])}>
      <Icon className="h-3 w-3" aria-hidden="true" />
      {categoryLabel[category]}
    </span>
  );
}

export function PriorityBadge({
  priority,
  label = 'priority',
}: {
  priority: Priority;
  label?: string;
}): ReactElement {
  return (
    <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-muted">
      <span className={cn('dot', priorityDot[priority])} aria-hidden="true" />
      <span className={priorityStyles[priority]}>{priorityLabel[priority]}</span> {label}
    </span>
  );
}

export function ConfidenceBadge({
  confidence,
}: {
  confidence: Confidence | null;
}): ReactElement {
  if (!confidence) {
    return (
      <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-muted">
        <MinusCircle className="h-3 w-3" aria-hidden="true" />
        No confidence
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-muted">
      <span className={cn('dot', confidenceDot[confidence])} aria-hidden="true" />
      <span className="text-ink">{confidenceLabel[confidence]}</span> confidence
    </span>
  );
}

export function EvidenceBadge({ status }: { status?: EvidenceStatus }): ReactElement | null {
  if (!status) return null;
  if (status === 'verified') {
    return (
      <span className="badge border-success-line bg-success-soft text-success">
        <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
        Evidence verified
      </span>
    );
  }
  if (status === 'unverified') {
    return (
      <span className="badge border-danger-line bg-danger-soft text-danger">
        <AlertTriangle className="h-3 w-3" aria-hidden="true" />
        Evidence rejected
      </span>
    );
  }
  if (status === 'missing') {
    return (
      <span className="badge border-warning-line bg-warning-soft text-warning">
        <AlertTriangle className="h-3 w-3" aria-hidden="true" />
        No evidence supplied
      </span>
    );
  }
  return (
    <span className="badge border-line bg-surface-2 text-muted">
      <MinusCircle className="h-3 w-3" aria-hidden="true" />
      Not applicable
    </span>
  );
}

export function DeliverableStatusBadge({
  status,
}: {
  status: Deliverable['status'];
}): ReactElement {
  return (
    <span
      className={cn(
        'badge',
        status === 'confirmed'
          ? 'border-success-line bg-success-soft text-success'
          : 'border-warning-line bg-warning-soft text-warning',
      )}
    >
      {status === 'confirmed' ? 'Confirmed deliverable' : 'Proposed — awaiting confirmation'}
    </span>
  );
}
