import {
  AlertCircle,
  Info,
  Loader2,
  RefreshCw,
  type LucideIcon,
} from 'lucide-react';
import type { ReactElement, ReactNode } from 'react';
import { cn } from '../utils/cn.js';

export function ErrorAlert({
  title = 'Something went wrong',
  message,
  onRetry,
  retryLabel = 'Try again',
  className,
}: {
  title?: string;
  message: string;
  onRetry?: () => void;
  retryLabel?: string;
  className?: string;
}): ReactElement {
  return (
    <div
      role="alert"
      className={cn(
        'flex flex-col gap-3 rounded-xl border border-danger-line bg-danger-soft p-4 text-sm text-danger sm:flex-row sm:items-start',
        className,
      )}
    >
      <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
      <div className="flex-1">
        <p className="font-medium">{title}</p>
        <p className="mt-1 text-[13px] leading-5">{message}</p>
      </div>
      {onRetry ? (
        <button type="button" onClick={onRetry} className="btn-secondary btn-sm shrink-0">
          <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
          {retryLabel}
        </button>
      ) : null}
    </div>
  );
}

export function InfoNote({
  children,
  tone = 'neutral',
}: {
  children: ReactNode;
  tone?: 'neutral' | 'warning';
}): ReactElement {
  const Icon: LucideIcon = tone === 'warning' ? AlertCircle : Info;
  return (
    <div
      className={cn(
        'flex gap-2.5 rounded-lg border p-3.5 text-xs leading-5',
        tone === 'warning'
          ? 'border-warning-line bg-warning-soft text-warning'
          : 'border-line bg-surface-2 text-muted',
      )}
    >
      <Icon className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      <div>{children}</div>
    </div>
  );
}

export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
  className,
}: {
  icon: LucideIcon;
  title: string;
  description: string;
  action?: ReactNode;
  className?: string;
}): ReactElement {
  return (
    <div
      className={cn(
        'flex flex-col items-center justify-center rounded-xl border border-dashed border-line-strong bg-surface px-6 py-14 text-center',
        className,
      )}
    >
      <span className="flex h-10 w-10 items-center justify-center rounded-lg border border-line bg-surface-2 text-muted">
        <Icon className="h-5 w-5" aria-hidden="true" />
      </span>
      <h2 className="mt-4 text-[15px] font-semibold text-ink">{title}</h2>
      <p className="mt-1.5 max-w-md text-sm leading-6 text-muted">{description}</p>
      {action ? <div className="mt-5">{action}</div> : null}
    </div>
  );
}

export function LoadingPanel({
  title,
  steps,
}: {
  title: string;
  steps?: string[];
}): ReactElement {
  return (
    <div className="card p-5" role="status" aria-live="polite">
      <div className="flex items-center gap-2.5">
        <Loader2 className="h-4 w-4 animate-spin text-accent" aria-hidden="true" />
        <p className="text-sm font-medium text-ink">{title}</p>
      </div>
      {steps ? (
        <ul className="mt-3 space-y-2 text-xs leading-5 text-muted">
          {steps.map((step) => (
            <li key={step} className="flex items-start gap-2">
              <span className="mt-2 h-1 w-1 shrink-0 rounded-full bg-accent/70" aria-hidden="true" />
              {step}
            </li>
          ))}
        </ul>
      ) : null}
      <div className="mt-5 space-y-2" aria-hidden="true">
        <div className="h-3 w-4/5 animate-pulse-soft rounded bg-ink/[0.06]" />
        <div className="h-3 w-full animate-pulse-soft rounded bg-ink/[0.06]" />
        <div className="h-3 w-2/3 animate-pulse-soft rounded bg-ink/[0.06]" />
      </div>
      <span className="sr-only">Please wait.</span>
    </div>
  );
}
