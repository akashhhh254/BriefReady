import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactElement } from 'react';
import type { ReportBlock, ReportDocument, ReportOrientation } from '../types/report.js';
import { cn } from '../utils/cn.js';
import { BlockView, ContentPage, CoverPage, SectionHeading, TocPage } from './ReportBlocks.js';
import {
  paginate,
  type FlowEntry,
  type MeasuredInfo,
  type PaginationResult,
  type SectionRef,
} from './pagination.js';
import './report.css';

const MM_TO_PX = 96 / 25.4;
const PAGE_PADDING_MM = 38; // 18mm top + 20mm bottom
const HEADING_GAP_PX = 21; // 5.5mm bottom margin on the section heading
const BODY_FONT_PX = 10 * (96 / 72);
const LINE_HEIGHT_FACTOR = 1.62;

export function getPageMetrics(orientation: ReportOrientation): {
  contentWidthPx: number;
  contentHeightPx: number;
  pageWidthMm: number;
  pageHeightMm: number;
  lineHeightPx: number;
  charsPerLine: number;
} {
  const pageWidthMm = orientation === 'landscape' ? 297 : 210;
  const pageHeightMm = orientation === 'landscape' ? 210 : 297;
  const contentWidthMm = pageWidthMm - 36;
  const contentHeightMm = pageHeightMm - PAGE_PADDING_MM;
  const contentWidthPx = contentWidthMm * MM_TO_PX;
  const lineHeightPx = BODY_FONT_PX * LINE_HEIGHT_FACTOR;
  return {
    contentWidthPx,
    contentHeightPx: contentHeightMm * MM_TO_PX,
    pageWidthMm,
    pageHeightMm,
    lineHeightPx,
    // Conservative average character width so text splitting never clips.
    charsPerLine: Math.max(24, Math.floor(contentWidthPx / (BODY_FONT_PX * 0.58))),
  };
}

export interface ReportViewerProps {
  doc: ReportDocument;
  orientation: ReportOrientation;
  zoom: number;
  onActivePageChange?: (page: number) => void;
  onPageCountChange?: (count: number) => void;
  onReady?: (ready: boolean) => void;
}

export function ReportViewer({
  doc,
  orientation,
  zoom,
  onActivePageChange,
  onPageCountChange,
  onReady,
}: ReportViewerProps): ReactElement {
  const metrics = useMemo(() => getPageMetrics(orientation), [orientation]);
  const measureRef = useRef<HTMLDivElement>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const [layout, setLayout] = useState<PaginationResult | null>(null);
  const [measureVersion, setMeasureVersion] = useState(0);

  const flow = useMemo<FlowEntry[]>(() => {
    const entries: FlowEntry[] = [];
    for (const section of doc.sections) {
      const ref: SectionRef = { id: section.id, number: section.number, title: section.title };
      entries.push({ type: 'heading', key: `heading-${section.id}`, section: ref, height: 0 });
      section.blocks.forEach((block, index) => {
        entries.push({
          type: 'block',
          key: `${section.id}-block-${index}`,
          section: ref,
          block,
          info: { height: 0 },
        });
      });
    }
    return entries;
  }, [doc]);

  useEffect(() => {
    let active = true;
    const rerun = (): void => {
      if (active) setMeasureVersion((version) => version + 1);
    };
    if (typeof document !== 'undefined' && document.fonts?.ready) {
      void document.fonts.ready.then(rerun);
    }
    const onResize = (): void => rerun();
    window.addEventListener('resize', onResize);
    return () => {
      active = false;
      window.removeEventListener('resize', onResize);
    };
  }, []);

  useLayoutEffect(() => {
    const surface = measureRef.current;
    if (!surface) return;

    const measured = flow.map((entry, index) => {
      const node = surface.querySelector<HTMLElement>(`[data-flow-index="${index}"]`);
      if (!node) return entry;
      const height = node.getBoundingClientRect().height;
      if (entry.type === 'heading') {
        return { ...entry, height: height + HEADING_GAP_PX };
      }

      const info: MeasuredInfo = { height };
      const block = entry.block;
      if (block.kind === 'table') {
        const caption = node.querySelector<HTMLElement>('.r-caption');
        const thead = node.querySelector<HTMLElement>('thead');
        const rows = Array.from(node.querySelectorAll<HTMLElement>('tbody tr'));
        info.table = {
          captionHeight: caption ? caption.getBoundingClientRect().height + 8 : 0,
          continuedHeight: 17,
          headerHeight: thead ? thead.getBoundingClientRect().height : 0,
          rowHeights: rows.map((row) => row.getBoundingClientRect().height),
        };
      }
      if (block.kind === 'kv') {
        info.kvRows = Array.from(node.querySelectorAll<HTMLElement>('tbody tr')).map(
          (row) => row.getBoundingClientRect().height,
        );
      }
      if (block.kind === 'bullets') {
        info.bulletItems = Array.from(node.querySelectorAll<HTMLElement>('li')).map(
          (item) => item.getBoundingClientRect().height + 6,
        );
      }
      return { ...entry, info };
    });

    setLayout(
      paginate(measured, {
        contentHeight: metrics.contentHeightPx,
        lineHeight: metrics.lineHeightPx,
        charsPerLine: metrics.charsPerLine,
      }),
    );
    // Re-measure whenever the document, orientation, or font load changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [flow, metrics.contentHeightPx, metrics.charsPerLine, metrics.lineHeightPx, measureVersion]);

  const totalPages = 2 + (layout?.pages.length ?? 0);

  useEffect(() => {
    onPageCountChange?.(totalPages);
    onReady?.(Boolean(layout));
  }, [layout, onPageCountChange, onReady, totalPages]);

  useEffect(() => {
    if (!layout || !rootRef.current) return;
    const root = rootRef.current;
    const frames = Array.from(root.querySelectorAll<HTMLElement>('[data-report-page]'));
    if (frames.length === 0 || typeof IntersectionObserver === 'undefined') return;

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
        if (visible) {
          const page = Number(visible.target.getAttribute('data-report-page'));
          if (Number.isFinite(page)) onActivePageChange?.(page);
        }
      },
      { rootMargin: '-35% 0px -55% 0px', threshold: [0, 0.2, 0.5, 1] },
    );
    frames.forEach((frame) => observer.observe(frame));
    return () => observer.disconnect();
  }, [layout, onActivePageChange, totalPages, zoom]);

  const jumpToPage = useCallback((page: number) => {
    const target = rootRef.current?.querySelector<HTMLElement>(`[data-report-page="${page}"]`);
    target?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, []);

  // Exposed for the page toolbar without lifting all preview state upward.
  useEffect(() => {
    const handler = (event: Event): void => {
      const detail = (event as CustomEvent<{ page?: number }>).detail;
      if (detail?.page) jumpToPage(detail.page);
    };
    window.addEventListener('briefready:jump-page', handler);
    return () => window.removeEventListener('briefready:jump-page', handler);
  }, [jumpToPage]);

  const pageNumbers = layout?.sectionStarts ?? {};
  const sectionById = useMemo(
    () => new Map(doc.sections.map((section) => [section.id, section])),
    [doc],
  );

  return (
    <div
      ref={rootRef}
      className={cn('report-viewer', orientation === 'landscape' && 'is-landscape')}
      data-report-root
    >
      <div
        ref={measureRef}
        className="report-measure"
        style={{ width: `${metrics.contentWidthPx}px` }}
        aria-hidden="true"
      >
        {flow.map((entry, index) => (
          <div
            key={entry.key}
            data-flow-index={index}
            className={entry.type === 'block' ? 'report-block-wrap' : undefined}
          >
            {entry.type === 'heading' ? (
              <SectionHeading section={sectionById.get(entry.section.id)!} />
            ) : (
              <BlockView block={entry.block as ReportBlock} />
            )}
          </div>
        ))}
      </div>

      <div className="report-page-gap" data-report-pages>
        <div
          className="report-page-frame"
          data-report-page={1}
          style={{ width: `${metrics.pageWidthMm * zoom}mm`, height: `${metrics.pageHeightMm * zoom}mm` }}
        >
          <div
            className="report-page-scaler report-page-shadow"
            style={{
              width: `${metrics.pageWidthMm}mm`,
              height: `${metrics.pageHeightMm}mm`,
              transform: `scale(${zoom})`,
            }}
          >
            <CoverPage document={doc} pageNumber={1} totalPages={totalPages} />
          </div>
        </div>

        <div
          className="report-page-frame"
          data-report-page={2}
          style={{ width: `${metrics.pageWidthMm * zoom}mm`, height: `${metrics.pageHeightMm * zoom}mm` }}
        >
          <div
            className="report-page-scaler report-page-shadow"
            style={{
              width: `${metrics.pageWidthMm}mm`,
              height: `${metrics.pageHeightMm}mm`,
              transform: `scale(${zoom})`,
            }}
          >
            <TocPage
              document={doc}
              pageNumbers={pageNumbers}
              pageNumber={2}
              totalPages={totalPages}
            />
          </div>
        </div>

        {(layout?.pages ?? []).map((page, index) => {
          const section = sectionById.get(page.section.id);
          if (!section) return null;
          const pageNumber = index + 3;
          return (
            <div
              key={page.id}
              className="report-page-frame"
              data-report-page={pageNumber}
              style={{
                width: `${metrics.pageWidthMm * zoom}mm`,
                height: `${metrics.pageHeightMm * zoom}mm`,
              }}
            >
              <div
                className="report-page-scaler report-page-shadow"
                style={{
                  width: `${metrics.pageWidthMm}mm`,
                  height: `${metrics.pageHeightMm}mm`,
                  transform: `scale(${zoom})`,
                }}
              >
                <ContentPage
                  document={doc}
                  section={section}
                  showHeading={page.showHeading}
                  pageNumber={pageNumber}
                  totalPages={totalPages}
                >
                  {page.items.map((item) => (
                    <div className="report-block-wrap" key={item.key}>
                      <BlockView block={item.block} />
                    </div>
                  ))}
                </ContentPage>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
