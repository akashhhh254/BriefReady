import type { ReactElement } from 'react';
import { Link } from 'react-router-dom';
import { cn } from '../utils/cn.js';

export function Logo({
  compact = false,
  className,
}: {
  compact?: boolean;
  className?: string;
}): ReactElement {
  return (
    <Link
      to="/"
      className={cn('group inline-flex items-center gap-2.5 rounded-lg', className)}
      aria-label="BriefReady home"
    >
      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-ink text-canvas transition-colors group-hover:bg-ink/85">
        <svg
          viewBox="0 0 24 24"
          fill="none"
          className="h-[18px] w-[18px]"
          aria-hidden="true"
        >
          <path
            d="M6.5 4.75h7.25L17.5 8.5v10.75h-11V4.75Z"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
          <path
            d="M13.5 4.95V8.7h3.7M9.25 12.25h5.5M9.25 15.25h3.25"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="m15.25 17.4 1.35 1.35 2.4-2.6"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="text-accent"
          />
        </svg>
      </span>
      <span className={cn('flex flex-col leading-none', compact && 'hidden sm:flex')}>
        <span className="text-[15px] font-semibold tracking-tight text-ink">BriefReady</span>
        <span className="mt-1 text-[9px] font-medium uppercase tracking-[0.18em] text-muted">
          Evidence-first briefs
        </span>
      </span>
    </Link>
  );
}
