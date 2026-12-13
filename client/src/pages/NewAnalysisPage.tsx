import {
  ArrowRight,
  CheckCircle2,
  CircleDashed,
  CircleHelp,
  Eraser,
  FileText,
  Info,
  Loader2,
  Lock,
  Sparkles,
  Wand2,
} from 'lucide-react';
import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type FormEvent,
  type ReactElement,
} from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { ErrorAlert, InfoNote, LoadingPanel } from '../components/Feedback.js';
import { ModeBadge } from '../components/ModeBadge.js';
import { PageHeader } from '../components/PageHeader.js';
import { useAnalyses } from '../context/AnalysisContext.js';
import { useConfig } from '../hooks/useConfig.js';
import { useDocumentTitle } from '../hooks/useDocumentTitle.js';
import { api, ApiError, errorMessage } from '../services/api.js';
import { cn } from '../utils/cn.js';

export const SAMPLE_REQUEST =
  'I need a modern e-commerce website for my clothing business. It should be fast and user-friendly. Complete it as soon as possible.';

const exampleRequests = [
  {
    label: 'Booking system',
    text: 'We need a booking system for our salon business. Customers should book appointments online and pay a deposit. It has to look professional and be easy to use.',
  },
  {
    label: 'Mobile app',
    text: 'I want a mobile app for my fitness startup where users can log workouts, follow training plans, and see their progress. We need it on iOS and Android as soon as possible.',
  },
  {
    label: 'Internal dashboard',
    text: 'Build an internal dashboard for our sales team to track leads and pipeline. It should integrate with our CRM and show reports for managers.',
  },
];

const checks = [
  {
    icon: CheckCircle2,
    tone: 'text-success',
    title: 'Confirmed',
    text: 'Explicitly stated and backed by an exact quotation.',
  },
  {
    icon: CircleHelp,
    tone: 'text-warning',
    title: 'Unclear',
    text: 'Vague, subjective, or conflicting wording that needs a question.',
  },
  {
    icon: CircleDashed,
    tone: 'text-danger',
    title: 'Missing',
    text: 'Necessary information that is absent from the request.',
  },
];

export function NewAnalysisPage(): ReactElement {
  useDocumentTitle('New analysis — BriefReady');
  const [searchParams, setSearchParams] = useSearchParams();
  const [input, setInput] = useState(() =>
    searchParams.get('sample') === '1' ? SAMPLE_REQUEST : '',
  );
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [errorTitle, setErrorTitle] = useState('Analysis failed');
  const [overLimit, setOverLimit] = useState(false);
  const [confirmClear, setConfirmClear] = useState(false);
  const { config, error: configError } = useConfig();
  const { addAnalysis } = useAnalyses();
  const navigate = useNavigate();
  const abortRef = useRef<AbortController | null>(null);

  const maxChars = config?.maxInputChars ?? 50_000;
  const charCount = input.length;
  const trimmedLength = input.trim().length;

  useEffect(() => {
    if (searchParams.get('sample') !== '1') return;
    setInput(SAMPLE_REQUEST);
    setSearchParams({}, { replace: true });
  }, [searchParams, setSearchParams]);

  useEffect(() => {
    setOverLimit(charCount > maxChars);
  }, [charCount, maxChars]);

  useEffect(
    () => () => {
      abortRef.current?.abort();
    },
    [],
  );

  useEffect(() => {
    if (!confirmClear) return;
    const timeout = setTimeout(() => setConfirmClear(false), 6000);
    return () => clearTimeout(timeout);
  }, [confirmClear]);

  const remaining = maxChars - charCount;
  const canSubmit = useMemo(
    () => !loading && trimmedLength > 0 && charCount <= maxChars,
    [loading, trimmedLength, charCount, maxChars],
  );

  const loadExample = (text: string): void => {
    setInput(text);
    setError(null);
    setConfirmClear(false);
  };

  const handleSubmit = async (event?: FormEvent): Promise<void> => {
    event?.preventDefault();
    if (loading) return;

    if (trimmedLength === 0) {
      setErrorTitle('Add a project request');
      setError('Paste the client request before running an analysis.');
      return;
    }

    if (charCount > maxChars) {
      setErrorTitle('Request is too long');
      setError(
        `Your request is ${charCount.toLocaleString()} characters. The maximum is ${maxChars.toLocaleString()}. Shorten it before analyzing — BriefReady does not silently truncate input.`,
      );
      return;
    }

    setLoading(true);
    setError(null);
    setConfirmClear(false);
    const controller = new AbortController();
    abortRef.current = controller;

    try {
      const response = await api.analyze(input, controller.signal);
      const record = addAnalysis(input, response);
      navigate(`/app/results/${record.id}`, { replace: true });
    } catch (requestError) {
      if (controller.signal.aborted) return;
      if (requestError instanceof ApiError) {
        setErrorTitle(
          requestError.code === 'RATE_LIMITED'
            ? 'Too many requests'
            : requestError.code === 'AI_TIMEOUT'
              ? 'The analysis timed out'
              : 'Analysis failed',
        );
        const details = Array.isArray(requestError.details)
          ? requestError.details
              .map((detail) =>
                typeof detail === 'object' && detail !== null && 'message' in detail
                  ? String((detail as { message: unknown }).message)
                  : '',
              )
              .filter(Boolean)
              .slice(0, 3)
          : [];
        setError([requestError.message, ...details].join(' '));
      } else {
        setErrorTitle('Analysis failed');
        setError(errorMessage(requestError));
      }
    } finally {
      abortRef.current = null;
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        kicker="New analysis"
        title="Analyze a Project Request"
        description="Paste your client's request to identify requirements, gaps, risks, and questions before development begins."
        actions={<ModeBadge />}
      />

      <form
        onSubmit={handleSubmit}
        className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_20rem] lg:items-start"
        aria-busy={loading}
      >
        <div className="card overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line px-4 py-3 sm:px-5">
            <div>
              <label htmlFor="project-request" className="text-[13px] font-medium text-ink">
                Client project request
              </label>
              <p className="mt-0.5 text-[11px] text-muted">
                Exact wording is preserved for evidence checks.
              </p>
            </div>
            <div className="flex items-center gap-1">
              <button
                type="button"
                className="btn-ghost btn-sm"
                onClick={() => loadExample(SAMPLE_REQUEST)}
                disabled={loading}
              >
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                Load example
              </button>
              <button
                type="button"
                className="btn-ghost btn-sm"
                onClick={() => setConfirmClear(true)}
                disabled={loading || input.length === 0}
              >
                <Eraser className="h-3.5 w-3.5" aria-hidden="true" />
                Clear
              </button>
            </div>
          </div>

          <div className="p-4 sm:p-5">
            {confirmClear ? (
              <div
                role="alert"
                className="mb-3 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-danger-line bg-danger-soft px-3 py-2 text-xs text-danger"
              >
                <span>Discard the current request?</span>
                <span className="flex items-center gap-1">
                  <button
                    type="button"
                    className="btn-ghost btn-sm"
                    onClick={() => setConfirmClear(false)}
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    className="btn-danger btn-sm"
                    onClick={() => {
                      setInput('');
                      setError(null);
                      setConfirmClear(false);
                    }}
                  >
                    Discard
                  </button>
                </span>
              </div>
            ) : null}

            <textarea
              id="project-request"
              className={cn(
                'textarea min-h-[22rem] resize-y font-normal sm:min-h-[24rem]',
                overLimit && 'border-danger focus:border-danger focus:ring-danger/15',
              )}
              placeholder={`Describe the project request here...\n\nExample:\nI need a modern e-commerce website for my clothing business. It should be fast and user-friendly. Complete it as soon as possible.`}
              value={input}
              onChange={(event) => {
                setInput(event.target.value);
                if (error) setError(null);
              }}
              onKeyDown={(event) => {
                if ((event.ctrlKey || event.metaKey) && event.key === 'Enter') {
                  event.preventDefault();
                  void handleSubmit();
                }
              }}
              rows={14}
              aria-describedby="char-counter request-help"
              aria-invalid={overLimit}
              disabled={loading}
              spellCheck
            />

            <div className="mt-2 flex flex-col gap-1.5 sm:flex-row sm:items-center sm:justify-between">
              <p id="request-help" className="text-[11px] leading-5 text-muted">
                Paste emails, chat messages, or notes. Nothing is truncated automatically.
              </p>
              <p
                id="char-counter"
                className={cn(
                  'shrink-0 text-[11px] tabular-nums',
                  overLimit
                    ? 'font-medium text-danger'
                    : remaining < 1000
                      ? 'text-warning'
                      : 'text-muted',
                )}
              >
                {charCount.toLocaleString()} / {maxChars.toLocaleString()} characters
              </p>
            </div>

            <div className="mt-2 h-1 overflow-hidden rounded-full bg-ink/[0.06]" aria-hidden="true">
              <div
                className={cn(
                  'h-full rounded-full transition-all',
                  overLimit ? 'bg-danger' : 'bg-accent',
                )}
                style={{ width: `${Math.min(100, (charCount / maxChars) * 100)}%` }}
              />
            </div>

            {overLimit ? (
              <p className="mt-2 text-[11px] font-medium text-danger" role="alert">
                This request is {Math.abs(remaining).toLocaleString()} characters over the limit.
                Shorten it before analyzing — nothing is truncated automatically.
              </p>
            ) : null}

            {configError ? (
              <InfoNote tone="warning">
                Could not load server configuration: {configError}. The default 50,000 character
                limit is shown; the server will still enforce its own limit.
              </InfoNote>
            ) : null}

            {error ? (
              <ErrorAlert
                className="mt-4"
                title={errorTitle}
                message={error}
                onRetry={canSubmit ? () => void handleSubmit() : undefined}
              />
            ) : null}

            <div className="mt-5 flex flex-col gap-3 border-t border-line pt-4 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-[11px] text-muted">
                <kbd className="rounded border border-line bg-surface-2 px-1 py-0.5 font-mono text-[10px]">
                  Ctrl
                </kbd>{' '}
                +{' '}
                <kbd className="rounded border border-line bg-surface-2 px-1 py-0.5 font-mono text-[10px]">
                  Enter
                </kbd>{' '}
                to analyze
              </p>
              <button type="submit" className="btn-primary" disabled={!canSubmit}>
                {loading ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                    Analyzing request…
                  </>
                ) : (
                  <>
                    <Wand2 className="h-4 w-4" aria-hidden="true" />
                    Analyze request
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </>
                )}
              </button>
            </div>
          </div>
        </div>

        <aside className="space-y-4">
          {loading ? (
            <LoadingPanel
              title="Analyzing your request"
              steps={[
                'Extracting explicit statements',
                'Verifying evidence against the original text',
                'Detecting ambiguity, conflicts, and gaps',
                'Preparing questions and an editable brief',
              ]}
            />
          ) : (
            <>
              <div className="rounded-xl border border-line bg-surface">
                <div className="border-b border-line px-4 py-3">
                  <h2 className="text-[13px] font-medium text-ink">What BriefReady checks</h2>
                </div>
                <ul className="divide-y divide-line">
                  {checks.map((check) => (
                    <li key={check.title} className="flex gap-3 px-4 py-3">
                      <check.icon className={cn('mt-0.5 h-4 w-4 shrink-0', check.tone)} aria-hidden="true" />
                      <div>
                        <p className="text-xs font-medium text-ink">{check.title}</p>
                        <p className="mt-0.5 text-[11px] leading-5 text-muted">{check.text}</p>
                      </div>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="rounded-xl border border-line bg-surface-2/60 p-4">
                <h2 className="flex items-center gap-2 text-[13px] font-medium text-ink">
                  <FileText className="h-3.5 w-3.5 text-muted" aria-hidden="true" />
                  Evidence rule
                </h2>
                <p className="mt-2 text-[11px] leading-5 text-muted">
                  A confirmed requirement must include an exact quotation from the request. If the
                  server cannot find the quotation, the item is downgraded to unclear and the
                  evidence is removed.
                </p>
              </div>

              <div className="rounded-xl border border-line bg-surface-2/60 p-4">
                <h2 className="flex items-center gap-2 text-[13px] font-medium text-ink">
                  <Lock className="h-3.5 w-3.5 text-muted" aria-hidden="true" />
                  Processing and privacy
                </h2>
                <p className="mt-2 text-[11px] leading-5 text-muted">
                  {config?.disclosure ??
                    'Analysis runs on the BriefReady server. Request bodies are never written to server logs, and results are stored only in this browser tab.'}
                </p>
              </div>

              <div className="rounded-xl border border-line bg-surface">
                <div className="border-b border-line px-4 py-3">
                  <h2 className="flex items-center gap-2 text-[13px] font-medium text-ink">
                    <Sparkles className="h-3.5 w-3.5 text-muted" aria-hidden="true" />
                    Start from an example
                  </h2>
                </div>
                <div className="divide-y divide-line">
                  {exampleRequests.map((example) => (
                    <button
                      key={example.label}
                      type="button"
                      onClick={() => loadExample(example.text)}
                      className="flex w-full items-center justify-between gap-3 px-4 py-2.5 text-left text-xs font-medium text-ink transition-colors hover:bg-ink/[0.03]"
                    >
                      {example.label}
                      <ArrowRight className="h-3 w-3 shrink-0 text-faint" aria-hidden="true" />
                    </button>
                  ))}
                </div>
              </div>
            </>
          )}

          <p className="flex items-start gap-2 px-1 text-[11px] leading-5 text-muted">
            <Info className="mt-0.5 h-3 w-3 shrink-0" aria-hidden="true" />
            Ambiguous or conflicting requests are normal. BriefReady surfaces the gaps instead of
            filling them in.
          </p>
        </aside>
      </form>
    </div>
  );
}
