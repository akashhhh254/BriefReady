import type { ReportDocument, ReportOrientation } from '../types/report.js';
import { reportToMarkdown } from './reportMarkdown.js';

export function safeReportFilename(title: string, extension: string): string {
  const slug = title
    .normalize('NFKD')
    .replace(/[^\p{L}\p{N}]+/gu, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80)
    .toLowerCase();
  return `${slug || 'project-report'}.${extension}`;
}

export function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 4000);
}

export function downloadReportMarkdown(doc: ReportDocument): void {
  const markdown = reportToMarkdown(doc);
  downloadBlob(
    new Blob([markdown], { type: 'text/markdown;charset=utf-8' }),
    safeReportFilename(doc.title, 'md'),
  );
}

export async function downloadReportDocx(
  doc: ReportDocument,
  orientation: ReportOrientation,
): Promise<void> {
  const { buildReportDocx } = await import('./reportDocx.js');
  const blob = await buildReportDocx(doc, orientation);
  downloadBlob(blob, safeReportFilename(doc.title, 'docx'));
}

function clonePagesForOutput(
  pages: HTMLElement[],
  orientation: ReportOrientation,
): { holder: HTMLDivElement; cleanup: () => void } {
  const holder = document.createElement('div');
  holder.setAttribute('aria-hidden', 'true');
  holder.className = `report-viewer${orientation === 'landscape' ? ' is-landscape' : ''}`;
  holder.style.cssText =
    'position:fixed;left:-20000px;top:0;z-index:-1;background:#ffffff;width:max-content;';
  pages.forEach((page) => holder.appendChild(page.cloneNode(true)));
  document.body.appendChild(holder);
  return {
    holder,
    cleanup: () => holder.remove(),
  };
}

export async function downloadReportPdf(
  pages: HTMLElement[],
  doc: ReportDocument,
  orientation: ReportOrientation,
  onProgress?: (completed: number, total: number) => void,
): Promise<void> {
  if (pages.length === 0) throw new Error('The report has not finished laying out yet.');
  if (typeof document !== 'undefined' && document.fonts?.ready) {
    await document.fonts.ready;
  }

  const [{ jsPDF }, { default: html2canvas }] = await Promise.all([
    import('jspdf'),
    import('html2canvas'),
  ]);

  const landscape = orientation === 'landscape';
  const widthMm = landscape ? 297 : 210;
  const heightMm = landscape ? 210 : 297;
  const pdf = new jsPDF({
    orientation: landscape ? 'landscape' : 'portrait',
    unit: 'mm',
    format: 'a4',
    compress: true,
  });

  const { holder, cleanup } = clonePagesForOutput(pages, orientation);
  try {
    const clones = Array.from(holder.querySelectorAll<HTMLElement>('.a4-page'));
    for (let index = 0; index < clones.length; index += 1) {
      const page = clones[index]!;
      const canvas = await html2canvas(page, {
        backgroundColor: '#ffffff',
        logging: false,
        scale: 1.5,
        useCORS: true,
        imageTimeout: 0,
        windowWidth: Math.ceil(page.scrollWidth),
        windowHeight: Math.ceil(page.scrollHeight),
      });
      if (index > 0) {
        pdf.addPage('a4', landscape ? 'landscape' : 'portrait');
      }
      pdf.addImage(canvas, 'JPEG', 0, 0, widthMm, heightMm, undefined, 'FAST');
      onProgress?.(index + 1, clones.length);
      // Let the browser paint progress and release the large canvas.
      await new Promise<void>((resolve) => {
        window.setTimeout(resolve, 0);
      });
    }

    pdf.setProperties({
      title: doc.title,
      subject: doc.subtitle,
      author: doc.preparedBy,
      creator: 'BriefReady',
    });
    pdf.save(safeReportFilename(doc.title, 'pdf'));
  } finally {
    cleanup();
  }
}

export function printReportPages(
  pages: HTMLElement[],
  doc: ReportDocument,
  orientation: ReportOrientation,
): void {
  if (pages.length === 0) return;

  // Replace any root left behind by a previous print that never fired afterprint.
  document.querySelectorAll('.report-print-root').forEach((stale) => stale.remove());
  document.getElementById('briefready-print-page-size')?.remove();

  const root = document.createElement('div');
  root.className = `report-print-root report-viewer${orientation === 'landscape' ? ' is-landscape' : ''}`;
  pages.forEach((page) => root.appendChild(page.cloneNode(true)));
  document.body.appendChild(root);

  const pageStyle = document.createElement('style');
  pageStyle.id = 'briefready-print-page-size';
  pageStyle.textContent = `@page { size: A4 ${orientation}; margin: 0; }`;
  document.head.appendChild(pageStyle);

  const previousTitle = document.title;
  document.title = `${doc.title} — BriefReady`;

  const cleanup = (): void => {
    document.title = previousTitle;
    root.remove();
    pageStyle.remove();
    window.removeEventListener('afterprint', cleanup);
  };

  window.addEventListener('afterprint', cleanup);
  window.print();
}
