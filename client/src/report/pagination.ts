import type { ReportBlock } from '../types/report.js';

export interface SectionRef {
  id: string;
  number: number;
  title: string;
}

export interface TableMeasurement {
  headerHeight: number;
  rowHeights: number[];
  captionHeight: number;
  continuedHeight: number;
}

export interface MeasuredInfo {
  height: number;
  table?: TableMeasurement;
  kvRows?: number[];
  bulletItems?: number[];
}

export interface FlowHeading {
  type: 'heading';
  key: string;
  section: SectionRef;
  height: number;
}

export interface FlowBlock {
  type: 'block';
  key: string;
  section: SectionRef;
  block: ReportBlock;
  info: MeasuredInfo;
}

export type FlowEntry = FlowHeading | FlowBlock;

export interface PageItem {
  key: string;
  block: ReportBlock;
}

export interface ReportPageModel {
  id: string;
  section: SectionRef;
  showHeading: boolean;
  items: PageItem[];
}

export interface PaginationResult {
  pages: ReportPageModel[];
  sectionStarts: Record<string, number>;
}

export interface PaginationMetrics {
  contentHeight: number;
  lineHeight: number;
  charsPerLine: number;
}

function estimateTextHeight(text: string, metrics: PaginationMetrics): number {
  const chars = Math.max(1, text.length);
  const lines = Math.max(1, Math.ceil(chars / metrics.charsPerLine));
  return lines * metrics.lineHeight;
}

/** Splits text on word boundaries into chunks that fit the supplied heights. */
export function chunkText(
  text: string,
  firstHeight: number,
  fullHeight: number,
  metrics: PaginationMetrics,
): string[] {
  const words = text.split(/\s+/).filter(Boolean);
  if (words.length === 0) return [''];
  const chunks: string[] = [];
  let index = 0;
  let guard = 0;

  while (index < words.length && guard < 500) {
    guard += 1;
    const available = chunks.length === 0 ? firstHeight : fullHeight;
    const maxLines = Math.max(1, Math.floor((available - metrics.lineHeight * 0.4) / metrics.lineHeight));
    const maxChars = Math.max(24, Math.floor(maxLines * metrics.charsPerLine));
    let current = '';

    while (index < words.length) {
      const word = words[index]!;
      const candidate = current ? `${current} ${word}` : word;
      if (current && candidate.length > maxChars) break;
      current = candidate;
      index += 1;
      if (current.length >= maxChars) break;
    }

    if (!current && index < words.length) {
      current = words[index]!;
      index += 1;
    }
    chunks.push(current);
  }

  return chunks.length > 0 ? chunks : [text];
}

/**
 * Assigns measured blocks to A4 pages. Every section starts on a fresh page.
 * Tables, key/value rows, and bullet lists are split on row/item boundaries so
 * a row never crosses a page. Repeated table headers are added by the renderer.
 */
export function paginate(entries: FlowEntry[], metrics: PaginationMetrics): PaginationResult {
  const pages: ReportPageModel[] = [];
  const sectionStarts: Record<string, number> = {};
  let current: ReportPageModel | null = null;
  let remaining = metrics.contentHeight;
  let pageCounter = 0;

  const flush = (): void => {
    if (current) {
      pages.push(current);
      current = null;
    }
  };

  const startPage = (section: SectionRef, showHeading: boolean): void => {
    flush();
    pageCounter += 1;
    current = {
      id: `page-${pageCounter}-${section.id}`,
      section,
      showHeading,
      items: [],
    };
    remaining = metrics.contentHeight;
  };

  const nextPage = (section: SectionRef): void => {
    startPage(section, false);
  };

  const place = (key: string, block: ReportBlock, height: number): void => {
    if (!current) return;
    current.items.push({ key, block });
    remaining -= Math.min(height, metrics.contentHeight);
  };

  const hasContent = (): boolean => Boolean(current && current.items.length > 0);

  const ensurePage = (section: SectionRef): void => {
    if (!current) startPage(section, false);
  };

  for (let i = 0; i < entries.length; i += 1) {
    const entry = entries[i]!;

    if (entry.type === 'heading') {
      startPage(entry.section, true);
      sectionStarts[entry.section.id] = pages.length + 3;
      remaining -= entry.height;
      continue;
    }

    const { section, block, info, key } = entry;
    ensurePage(section);

    // Keep a subheading with at least a few lines of the content that follows.
    if (block.kind === 'subheading') {
      const next = entries[i + 1];
      const nextHeight =
        next && next.type === 'block' && next.section.id === section.id ? next.info.height : 0;
      if (hasContent() && remaining < info.height + Math.min(nextHeight, 96)) {
        nextPage(section);
      }
    }

    if (info.height <= remaining + 0.5) {
      place(key, block, info.height);
      continue;
    }

    if (block.kind === 'table' && info.table) {
      splitTable(entry as FlowBlock, section, metrics);
      continue;
    }

    if (block.kind === 'kv' && info.kvRows) {
      splitKv(entry as FlowBlock, section, metrics);
      continue;
    }

    if (block.kind === 'bullets' && info.bulletItems) {
      splitBullets(entry as FlowBlock, section, metrics);
      continue;
    }

    if (info.height <= metrics.contentHeight - 0.5) {
      if (hasContent()) nextPage(section);
      if (info.height <= remaining + 0.5) {
        place(key, block, info.height);
        continue;
      }
    }

    // A single paragraph or callout taller than a full page: split by words.
    const text = block.kind === 'paragraph' || block.kind === 'callout' ? block.text : '';
    if (!text) {
      place(key, block, Math.min(info.height, metrics.contentHeight));
      continue;
    }

    const callout = block.kind === 'callout' ? block : null;
    const overhead = callout ? 26 + (callout.title ? 18 : 0) : 0;
    const chunks = chunkText(
      text,
      Math.max(metrics.lineHeight, remaining - overhead),
      Math.max(metrics.lineHeight, metrics.contentHeight - overhead),
      metrics,
    );

    chunks.forEach((chunk, index) => {
      const chunkHeight =
        estimateTextHeight(chunk, metrics) +
        (callout ? (index === 0 && callout.title ? 18 : 0) + 26 : 0);
      if (hasContent() && chunkHeight > remaining + 0.5) nextPage(section);
      const chunkBlock: ReportBlock =
        block.kind === 'paragraph'
          ? { kind: 'paragraph', text: chunk }
          : {
              kind: 'callout',
              tone: callout?.tone ?? 'info',
              title:
                index === 0
                  ? callout?.title
                  : callout?.title
                    ? `${callout.title} (continued)`
                    : undefined,
              text: chunk,
            };
      place(`${key}-chunk-${index}`, chunkBlock, chunkHeight);
    });
  }

  flush();

  return { pages, sectionStarts };

  /* ----------------------------------------------------------------------- */

  function splitTable(entry: FlowBlock, section: SectionRef, size: PaginationMetrics): void {
    if (entry.block.kind !== 'table' || !entry.info.table) {
      place(entry.key, entry.block, Math.min(entry.info.height, size.contentHeight));
      return;
    }
    const block = entry.block;
    const table = entry.info.table;
    let rowIndex = 0;
    let firstChunk = true;
    let guard = 0;

    while (rowIndex < block.rows.length && guard < 200) {
      guard += 1;
      const base =
        table.headerHeight + (firstChunk ? table.captionHeight : table.continuedHeight);
      if (remaining < base + (table.rowHeights[rowIndex] ?? 0) && hasContent()) {
        nextPage(section);
        continue;
      }

      let height = base;
      let end = rowIndex;
      while (end < block.rows.length) {
        const rowHeight = table.rowHeights[end] ?? 0;
        if (height + rowHeight > remaining - 0.5) break;
        height += rowHeight;
        end += 1;
      }
      if (end === rowIndex) {
        end = rowIndex + 1;
        height = Math.min(remaining, size.contentHeight);
      }

      const chunkBlock: ReportBlock = {
        ...block,
        rows: block.rows.slice(rowIndex, end),
        caption: firstChunk ? block.caption : undefined,
        continued: !firstChunk,
      };
      place(`${entry.key}-table-${rowIndex}`, chunkBlock, height);
      rowIndex = end;
      firstChunk = false;
      if (rowIndex < block.rows.length) nextPage(section);
    }
  }

  function splitKv(entry: FlowBlock, section: SectionRef, size: PaginationMetrics): void {
    if (entry.block.kind !== 'kv' || !entry.info.kvRows) {
      place(entry.key, entry.block, Math.min(entry.info.height, size.contentHeight));
      return;
    }
    const block = entry.block;
    const rows = entry.info.kvRows;
    let index = 0;
    let guard = 0;

    while (index < block.rows.length && guard < 200) {
      guard += 1;
      if (remaining < (rows[index] ?? 0) && hasContent()) {
        nextPage(section);
        continue;
      }
      let height = 0;
      let end = index;
      while (end < block.rows.length) {
        const rowHeight = rows[end] ?? 0;
        if (height + rowHeight > remaining - 0.5) break;
        height += rowHeight;
        end += 1;
      }
      if (end === index) {
        end = index + 1;
        height = Math.min(remaining, size.contentHeight);
      }
      place(`${entry.key}-kv-${index}`, { ...block, rows: block.rows.slice(index, end) }, height);
      index = end;
      if (index < block.rows.length) nextPage(section);
    }
  }

  function splitBullets(entry: FlowBlock, section: SectionRef, size: PaginationMetrics): void {
    if (entry.block.kind !== 'bullets' || !entry.info.bulletItems) {
      place(entry.key, entry.block, Math.min(entry.info.height, size.contentHeight));
      return;
    }
    const block = entry.block;
    const heights = entry.info.bulletItems;
    const base = block.start ?? 0;
    let index = 0;
    let guard = 0;

    while (index < block.items.length && guard < 300) {
      guard += 1;

      // A single bullet taller than a page: split its text across pages.
      if ((heights[index] ?? 0) > size.contentHeight) {
        const chunks = chunkText(
          block.items[index] ?? '',
          Math.max(size.lineHeight, remaining),
          size.contentHeight,
          size,
        );
        for (const chunk of chunks) {
          const height = estimateTextHeight(chunk, size);
          if (hasContent() && height > remaining + 0.5) nextPage(section);
          place(`${entry.key}-li-${index}`, {
            ...block,
            items: [chunk],
            start: block.ordered ? base + index : undefined,
          }, height);
        }
        index += 1;
        if (index < block.items.length) nextPage(section);
        continue;
      }

      if (remaining < (heights[index] ?? 0) && hasContent()) {
        nextPage(section);
        continue;
      }

      let height = 0;
      let end = index;
      while (end < block.items.length) {
        const itemHeight = heights[end] ?? 0;
        if (height + itemHeight > remaining - 0.5) break;
        height += itemHeight;
        end += 1;
      }
      if (end === index) {
        end = index + 1;
        height = Math.min(remaining, size.contentHeight);
      }

      place(`${entry.key}-list-${index}`, {
        ...block,
        items: block.items.slice(index, end),
        start: block.ordered ? base + index : undefined,
      }, height);
      index = end;
      if (index < block.items.length) nextPage(section);
    }
  }
}
