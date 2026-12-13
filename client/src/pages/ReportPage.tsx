import {
  ArrowLeft,
  Check,
  ChevronLeft,
  ChevronRight,
  Download,
  FilePlus2,
  FileText,
  Loader2,
  Maximize2,
  Minus,
  PenLine,
  Plus,
  Printer,
  Sparkles,
} from 'lucide-react';
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactElement,
} from 'react';
import { Link, useParams } from 'react-router-dom';
import { EmptyState } from '../components/Feedback.js';
import { PageHeader } from '../components/PageHeader.js';
import { useAnalyses } from '../context/AnalysisContext.js';
import { useDocumentTitle } from '../hooks/useDocumentTitle.js';
import { ReportEditor } from '../report/ReportEditor.js';
import { ReportViewer } from '../report/ReportViewer.js';
import type { ReportDraft, ReportOrientation } from '../types/report.js';
import { cn } from '../utils/cn.js';
import { buildReportDocument } from '../utils/reportDocument.js';
import { fillMissingReportFields, normalizeReportDraft } from '../utils/reportDefaults.js';
import {
  downloadReportDocx,
  downloadReportMarkdown,
  downloadReportPdf,
  printReportPages,
} from '../utils/reportExports.js';

type SaveState = 'saved' | 'saving';
type ExportKind = 'pdf' | 'docx' | 'print' | 'markdown' | null;

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : 'The export failed. Please try again.';
}

export function ReportPage(): ReactElement {
  useDocumentTitle('Project report — BriefReady');
  const { id } = useParams<{ id: string }>();
  const { getRecord, updateReport } = useAnalyses();
  const record = id ? getRecord(id) : undefined;

  const [draft, setDraft] = useState<ReportDraft | null>(null);
  const [saveState, setSaveState] = useState<SaveState>('saved');
  const [orientation, setOrientation] = useState<ReportOrientation>('portrait');
  const [zoom, setZoom] = useState(0.9);
  const [activePage, setActivePage] = useState(1);
  const [pageCount, setPageCount] = useState(0);
  const [ready, setReady] = useState(false);
  const [mobilePane, setMobilePane] = useState<'preview' | 'edit'>('preview');
  const [exporting, setExporting] = useState<ExportKind>(null);
  const [progress, setProgress] = useState<{ done: number; total: number } | null>(null);
  const [exportError, setExportError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const previewRef = useRef<HTMLDivElement>(null);
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pendingSave = useRef<{ id: string; draft: ReportDraft } | null>(null);
  const autoFitRef = useRef(true);

  useEffect(() => {
    if (!record) {
      setDraft(null);
      return;
    }
    setDraft(normalizeReportDraft(record.reportDraft, record.analysis));
    setSaveState('saved');
    setNotice(null);
    // Reset only when the selected analysis changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [record?.id]);

  useEffect(() => {
    if (!record || !draft) return;
    pendingSave.current = { id: record.id, draft };
    setSaveState('saving');
    if (saveTimer.current) clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(() => {
      updateReport(record.id, draft);
      pendingSave.current = null;
      setSaveState('saved');
    }, 350);
    return () => {
      if (saveTimer.current) clearTimeout(saveTimer.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [draft]);

  useEffect(
    () => () => {
      if (saveTimer.current) clearTimeout(saveTimer.current);
      const pending = pendingSave.current;
      if (pending) {
        updateReport(pending.id, pending.draft);
        pendingSave.current = null;
      }
    },
    [updateReport],
  );

  const doc = useMemo(() => {
    if (!record || !draft) return null;
    return buildReportDocument({ draft, meta: record.meta, createdAt: record.createdAt });
  }, [draft, record]);

  const fitWidth = useCallback(
    (targetOrientation: ReportOrientation = orientation) => {
      const element = previewRef.current;
      if (!element) return;
      const available = Math.max(280, element.clientWidth - 40);
      const pageWidth = targetOrientation === 'landscape' ? 1122.5 : 793.7;
      const next = Math.min(1.15, Math.max(0.32, available / pageWidth));
      setZoom(Number(next.toFixed(2)));
    },
    [orientation],
  );

  const hasDocument = Boolean(record && draft);

  useEffect(() => {
    if (!hasDocument) return;
    autoFitRef.current = true;
    const frame = requestAnimationFrame(() => fitWidth(orientation));
    return () => cancelAnimationFrame(frame);
  }, [hasDocument, orientation, record?.id, fitWidth]);

  useEffect(() => {
    if (!hasDocument) return;
    const element = previewRef.current;
    if (!element || typeof ResizeObserver === 'undefined') return;
    let frame = 0;
    const observer = new ResizeObserver(() => {
      if (!autoFitRef.current) return;
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => fitWidth());
    });
    observer.observe(element);
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
    };
  }, [fitWidth, hasDocument]);

  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => setNotice(null), 3500);
    return () => clearTimeout(timer);
  }, [notice]);

  const handlePageCount = useCallback((count: number) => setPageCount(count), []);
  const handleActivePage = useCallback((page: number) => setActivePage(page), []);
  const handleReady = useCallback((value: boolean) => setReady(value), []);

  const getPages = useCallback((): HTMLElement[] => {
    const container = previewRef.current;
    if (!container) return [];
    return Array.from(container.querySelectorAll<HTMLElement>('[data-export-page]'));
  }, []);

  const jumpToPage = useCallback((page: number) => {
    const clamped = Math.min(Math.max(1, page), pageCount || 1);
    setActivePage(clamped);
    const target = previewRef.current?.querySelector<HTMLElement>(
      `[data-report-page="${clamped}"]`,
    );
    target?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, [pageCount]);

  const exportPdf = async (): Promise<void> => {
    if (!doc) return;
    setExportError(null);
    setExporting('pdf');
    setProgress({ done: 0, total: pageCount });
    try {
      await downloadReportPdf(getPages(), doc, orientation, (done, total) => {
        setProgress({ done, total });
      });
      setNotice('PDF downloaded.');
    } catch (error) {
      setExportError(errorMessage(error));
    } finally {
      setExporting(null);
      setProgress(null);
    }
  };

  const exportDocx = async (): Promise<void> => {
    if (!doc) return;
    setExportError(null);
    setExporting('docx');
    try {
      await downloadReportDocx(doc, orientation);
      setNotice('Editable DOCX downloaded.');
    } catch (error) {
      setExportError(errorMessage(error));
    } finally {
      setExporting(null);
    }
  };

  const exportMarkdown = (): void => {
    if (!doc) return;
    setExportError(null);
    setExporting('markdown');
    try {
      downloadReportMarkdown(doc);
      setNotice('Markdown downloaded.');
    } catch (error) {
      setExportError(errorMessage(error));
    } finally {
      setExporting(null);
    }
  };

  const printDocument = (): void => {
    if (!doc) return;
    setExportError(null);
    setExporting('print');
    try {
      printReportPages(getPages(), doc, orientation);
    } catch (error) {
      setExportError(errorMessage(error));
    } finally {
      setExporting(null);
    }
  };

  const fillEmpty = (): void => {
    if (!record || !draft) return;
    setDraft(fillMissingReportFields(draft, record.analysis));
    setNotice('Empty fields filled from the analysis. Your edits were kept.');
  };

  if (!record || !draft || !doc) {
    return (
      <div className="mx-auto max-w-2xl py-8">
        <EmptyState
          icon={Sparkles}
          title="This report is not in the current session"
          description="Reports are generated from analyses stored only in this browser tab. Run the original request again to recreate the analysis and report."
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

  const busy = exporting !== null;
  const zoomPercent = Math.round(zoom * 100);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Link
          to={`/app/results/${record.id}`}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-muted transition-colors hover:text-ink"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          Back to analysis
        </Link>
        <div className="flex flex-wrap items-center gap-2 text-[11px] text-muted">
          <span className="inline-flex items-center gap-1.5 rounded-md border border-line bg-surface px-2 py-1">
            <FileText className="h-3 w-3" aria-hidden="true" />
            A4 · 210 × 297 mm
          </span>
          <span className="rounded-md border border-line bg-surface px-2 py-1">
            {doc.sections.length} sections
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-md border border-line bg-surface px-2 py-1">
            <span
              className={cn(
                'h-1.5 w-1.5 rounded-full',
                saveState === 'saved' ? 'bg-success' : 'bg-warning',
              )}
              aria-hidden="true"
            />
            {saveState === 'saved' ? 'Saved in this tab' : 'Saving…'}
          </span>
        </div>
      </div>

      <PageHeader
        kicker="Client-ready report"
        title={draft.projectTitle || 'Project report'}
        description="A 20-section consultancy document. Edit any field on the right — the A4 preview and every export use your current text."
        actions={
          <>
            <button
              type="button"
              className="btn-secondary"
              onClick={printDocument}
              disabled={busy || !ready}
            >
              <Printer className="h-4 w-4" aria-hidden="true" />
              Print
            </button>
            <button
              type="button"
              className="btn-primary"
              onClick={() => void exportPdf()}
              disabled={busy || !ready}
            >
              {exporting === 'pdf' ? (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              ) : (
                <Download className="h-4 w-4" aria-hidden="true" />
              )}
              {exporting === 'pdf' ? 'Building PDF…' : 'Download PDF'}
            </button>
          </>
        }
      >
        <div className="mt-4 flex flex-wrap items-center gap-2 text-[11px]">
          <span className="rounded-md border border-line bg-surface-2 px-2 py-1 text-muted">
            {doc.modeLabel}
          </span>
          <span className="rounded-md border border-accent/20 bg-accent-soft px-2 py-1 text-accent-ink">
            {draft.confirmedRequirements.length} confirmed · {draft.clientQuestions.length} open
            questions
          </span>
          <Link
            to={`/app/brief/${record.id}`}
            className="inline-flex items-center gap-1 rounded-md border border-line bg-surface px-2 py-1 font-medium text-muted transition-colors hover:text-ink"
          >
            <PenLine className="h-3 w-3" aria-hidden="true" />
            Edit brief
          </Link>
        </div>
      </PageHeader>

      {exportError ? (
        <div role="alert" className="rounded-lg border border-danger-line bg-danger-soft px-4 py-3 text-xs text-danger">
          {exportError}
        </div>
      ) : null}
      {notice ? (
        <div
          role="status"
          className="flex items-center gap-2 rounded-lg border border-success-line bg-success-soft px-4 py-3 text-xs text-success"
        >
          <Check className="h-3.5 w-3.5" aria-hidden="true" />
          {notice}
        </div>
      ) : null}

      <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_420px] xl:items-start">
        <div className={cn('min-w-0 space-y-3', mobilePane === 'edit' && 'hidden xl:block')}>
          <div className="sticky top-2 z-20 rounded-xl border border-line bg-surface/95 p-2.5 shadow-sm backdrop-blur">
            <div className="flex flex-wrap items-center gap-2">
              <div className="flex items-center gap-1 rounded-lg border border-line bg-surface p-0.5">
                <button
                  type="button"
                  className="flex h-7 w-7 items-center justify-center rounded-md text-muted transition-colors hover:bg-surface-2 hover:text-ink disabled:opacity-40"
                  onClick={() => jumpToPage(activePage - 1)}
                  disabled={activePage <= 1}
                  aria-label="Previous page"
                >
                  <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                </button>
                <label className="flex items-center gap-1 px-1 text-[11px] text-muted">
                  <span className="sr-only">Page</span>
                  <select
                    className="rounded border-0 bg-transparent py-0.5 pr-1 text-[11px] font-medium text-ink focus:outline-none"
                    value={Math.min(activePage, pageCount || 1)}
                    onChange={(event) => jumpToPage(Number(event.target.value))}
                    aria-label="Go to page"
                  >
                    {Array.from({ length: Math.max(pageCount, 1) }, (_, index) => index + 1).map(
                      (page) => (
                        <option key={page} value={page}>
                          {page}
                        </option>
                      ),
                    )}
                  </select>
                  <span className="whitespace-nowrap">/ {pageCount || '…'}</span>
                </label>
                <button
                  type="button"
                  className="flex h-7 w-7 items-center justify-center rounded-md text-muted transition-colors hover:bg-surface-2 hover:text-ink disabled:opacity-40"
                  onClick={() => jumpToPage(activePage + 1)}
                  disabled={activePage >= pageCount}
                  aria-label="Next page"
                >
                  <ChevronRight className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>

              <div className="flex items-center gap-1 rounded-lg border border-line bg-surface p-0.5">
                <button
                  type="button"
                  className="flex h-7 w-7 items-center justify-center rounded-md text-muted transition-colors hover:bg-surface-2 hover:text-ink"
                  onClick={() => {
                    autoFitRef.current = false;
                    setZoom((value) => Number(Math.max(0.3, value - 0.1).toFixed(2)));
                  }}
                  aria-label="Zoom out"
                  disabled={busy}
                >
                  <Minus className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
                <span className="min-w-[3.1rem] text-center text-[11px] font-medium tabular-nums text-ink">
                  {zoomPercent}%
                </span>
                <button
                  type="button"
                  className="flex h-7 w-7 items-center justify-center rounded-md text-muted transition-colors hover:bg-surface-2 hover:text-ink"
                  onClick={() => {
                    autoFitRef.current = false;
                    setZoom((value) => Number(Math.min(1.6, value + 0.1).toFixed(2)));
                  }}
                  aria-label="Zoom in"
                  disabled={busy}
                >
                  <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  className="ml-0.5 flex h-7 items-center gap-1 rounded-md px-2 text-[11px] font-medium text-muted transition-colors hover:bg-surface-2 hover:text-ink"
                  onClick={() => {
                    autoFitRef.current = true;
                    fitWidth();
                  }}
                  title="Fit page width"
                  disabled={busy}
                >
                  <Maximize2 className="h-3 w-3" aria-hidden="true" />
                  Fit
                </button>
              </div>

              <div className="flex items-center gap-1 rounded-lg border border-line bg-surface p-0.5">
                <button
                  type="button"
                  className={cn(
                    'rounded-md px-2 py-1 text-[11px] font-medium transition-colors',
                    orientation === 'portrait'
                      ? 'bg-ink text-canvas'
                      : 'text-muted hover:bg-surface-2 hover:text-ink',
                  )}
                  onClick={() => setOrientation('portrait')}
                  aria-pressed={orientation === 'portrait'}
                  disabled={busy}
                >
                  Portrait
                </button>
                <button
                  type="button"
                  className={cn(
                    'rounded-md px-2 py-1 text-[11px] font-medium transition-colors',
                    orientation === 'landscape'
                      ? 'bg-ink text-canvas'
                      : 'text-muted hover:bg-surface-2 hover:text-ink',
                  )}
                  onClick={() => setOrientation('landscape')}
                  aria-pressed={orientation === 'landscape'}
                  disabled={busy}
                >
                  Landscape
                </button>
              </div>

              <div className="ml-auto flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  className="btn-secondary btn-sm"
                  onClick={() => void exportDocx()}
                  disabled={busy || !ready}
                >
                  {exporting === 'docx' ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                  ) : (
                    <FileText className="h-3.5 w-3.5" aria-hidden="true" />
                  )}
                  DOCX
                </button>
                <button
                  type="button"
                  className="btn-secondary btn-sm"
                  onClick={exportMarkdown}
                  disabled={busy}
                >
                  <Download className="h-3.5 w-3.5" aria-hidden="true" />
                  Markdown
                </button>
                <button
                  type="button"
                  className="btn-ghost btn-sm xl:hidden"
                  onClick={() => setMobilePane('edit')}
                >
                  <PenLine className="h-3.5 w-3.5" aria-hidden="true" />
                  Edit content
                </button>
              </div>
            </div>

            {progress && exporting === 'pdf' ? (
              <div className="mt-2 flex items-center gap-2 text-[11px] text-muted">
                <Loader2 className="h-3 w-3 animate-spin" aria-hidden="true" />
                Rendering page {Math.max(progress.done, 1)} of {progress.total}…
                <span className="ml-auto tabular-nums">
                  {Math.round((progress.done / Math.max(progress.total, 1)) * 100)}%
                </span>
              </div>
            ) : null}
          </div>

          <div
            ref={previewRef}
            className="report-paper-area overflow-x-auto rounded-xl border border-line p-4 sm:p-6"
          >
            <ReportViewer
              doc={doc}
              orientation={orientation}
              zoom={zoom}
              onActivePageChange={handleActivePage}
              onPageCountChange={handlePageCount}
              onReady={handleReady}
            />
          </div>
        </div>

        <aside
          className={cn(
            'min-w-0',
            mobilePane === 'preview' ? 'hidden xl:block' : 'block',
          )}
        >
          <div className="rounded-xl border border-line bg-surface xl:sticky xl:top-2">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line px-3 py-2.5">
              <div>
                <p className="text-[12px] font-semibold text-ink">Edit report</p>
                <p className="text-[10px] text-faint">Autosaves in this browser tab</p>
              </div>
              <div className="flex items-center gap-1.5">
                <button type="button" className="btn-ghost btn-sm" onClick={fillEmpty}>
                  <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                  Fill empty
                </button>
                <button
                  type="button"
                  className="btn-secondary btn-sm xl:hidden"
                  onClick={() => setMobilePane('preview')}
                >
                  View
                </button>
              </div>
            </div>
            <div className="max-h-[calc(100vh-9rem)] overflow-y-auto p-3">
              <ReportEditor draft={draft} onChange={setDraft} />
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
