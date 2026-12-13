import type { ReactElement, ReactNode } from 'react';
import type { ReportBlock, ReportDocument, ReportSection } from '../types/report.js';

function withLineBreaks(value: string): ReactNode[] {
  return value.split(/\r?\n/).flatMap((line, index) => {
    if (index === 0) return [line];
    return [<br key={`br-${index}`} />, line];
  });
}

function TableBlock({
  block,
}: {
  block: Extract<ReportBlock, { kind: 'table' }>;
}): ReactElement {
  const headers = block.columns;
  const widths = block.widths;
  return (
    <div>
      {block.caption ? <p className="r-caption">{block.caption}</p> : null}
      {block.continued ? <p className="r-continued">Table continued</p> : null}
      <table className="r-table">
        {widths && widths.length === headers.length ? (
          <colgroup>
            {widths.map((width, index) => (
              <col key={index} style={{ width: `${width}%` }} />
            ))}
          </colgroup>
        ) : null}
        <thead>
          <tr>
            {headers.map((header, index) => (
              <th key={`${header}-${index}`} scope="col">
                {header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {block.rows.map((row, rowIndex) => (
            <tr key={rowIndex}>
              {headers.map((_, cellIndex) => (
                <td key={cellIndex}>{withLineBreaks(row[cellIndex] ?? '')}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function KvBlock({ block }: { block: Extract<ReportBlock, { kind: 'kv' }> }): ReactElement {
  return (
    <table className="r-kv">
      <tbody>
        {block.rows.map((row, index) => (
          <tr key={index}>
            <th scope="row">{row.label}</th>
            <td>{withLineBreaks(row.value)}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

export function BlockView({ block }: { block: ReportBlock }): ReactElement | null {
  switch (block.kind) {
    case 'paragraph':
      return <p className="r-para">{block.text}</p>;
    case 'subheading':
      return <h3 className="r-subhead">{block.text}</h3>;
    case 'bullets':
      return (
        <ol
          className={`r-list${block.ordered ? ' r-list-ordered' : ''}`}
          start={block.ordered ? (block.start ?? 0) + 1 : undefined}
        >
          {block.items.map((item, index) => (
            <li key={index}>{item}</li>
          ))}
        </ol>
      );
    case 'table':
      return <TableBlock block={block} />;
    case 'kv':
      return <KvBlock block={block} />;
    case 'callout':
      return (
        <div className={`r-callout ${block.tone}`}>
          {block.title ? <p className="r-callout-title">{block.title}</p> : null}
          <p>{block.text}</p>
        </div>
      );
    case 'section-heading':
      return null;
    default:
      return null;
  }
}

export function BlockWrapper({
  block,
  ...rest
}: {
  block: ReportBlock;
  'data-flow-index'?: number;
}): ReactElement {
  return (
    <div className="report-block-wrap" {...rest}>
      <BlockView block={block} />
    </div>
  );
}

export function SectionHeading({ section }: { section: ReportSection }): ReactElement {
  return (
    <div className="report-section-head">
      <span className="report-section-num" aria-hidden="true">
        {String(section.number).padStart(2, '0')}
      </span>
      <div>
        <p className="report-section-kicker">Section {section.number} of 20</p>
        <h2 className="report-section-title">{section.title}</h2>
      </div>
    </div>
  );
}

export function CoverPage({
  document,
  pageNumber,
  totalPages,
}: {
  document: ReportDocument;
  pageNumber: number;
  totalPages: number;
}): ReactElement {
  return (
    <article className="a4-page cover" aria-label="Report cover" data-export-page>
      <div className="cover-inner">
        <div>
          <div className="cover-brand">
            <span className="cover-brand-mark" aria-hidden="true">
              B
            </span>
            BriefReady
          </div>
          <div className="cover-rule" />
          <h1 className="cover-title">{document.title}</h1>
          <p className="cover-subtitle">{document.subtitle}</p>
        </div>

        <div className="cover-meta">
          <div className="cover-meta-row">
            <span className="cover-meta-label">Prepared for</span>
            <span className="cover-meta-value">{document.preparedFor}</span>
          </div>
          <div className="cover-meta-row">
            <span className="cover-meta-label">Prepared by</span>
            <span className="cover-meta-value">{document.preparedBy}</span>
          </div>
          <div className="cover-meta-row">
            <span className="cover-meta-label">Date</span>
            <span className="cover-meta-value">{document.date}</span>
          </div>
          <div className="cover-meta-row">
            <span className="cover-meta-label">Version</span>
            <span className="cover-meta-value">{document.version}</span>
          </div>
          <div className="cover-meta-row">
            <span className="cover-meta-label">Analysis</span>
            <span className="cover-meta-value">{document.modeLabel}</span>
          </div>
        </div>

        <div className="cover-disclaimer">
          <strong>Important</strong>
          {document.disclaimer}
        </div>

        <div className="cover-footer">
          <span>{document.footerNote}</span>
          <span>
            Page {pageNumber} of {totalPages}
          </span>
        </div>
      </div>
    </article>
  );
}

export function TocPage({
  document,
  pageNumbers,
  pageNumber,
  totalPages,
}: {
  document: ReportDocument;
  pageNumbers: Record<string, number>;
  pageNumber: number;
  totalPages: number;
}): ReactElement {
  return (
    <article className="a4-page" aria-label="Table of contents" data-export-page>
      <header className="a4-running-head">
        <strong>BriefReady</strong>
        <span>{document.title}</span>
      </header>
      <div className="a4-content">
        <p className="toc-kicker">Report contents</p>
        <h2 className="toc-heading">Contents</h2>
        <ol className="toc-list">
          {document.sections.map((section) => (
            <li className="toc-item" key={section.id}>
              <span className="toc-number">{String(section.number).padStart(2, '0')}</span>
              <span className="toc-title">{section.title}</span>
              <span className="toc-dots" aria-hidden="true" />
              <span className="toc-page">{pageNumbers[section.id] ?? '—'}</span>
            </li>
          ))}
        </ol>
        <p className="toc-note">
          Confirmed requirements are limited to items with verbatim client evidence. Architecture,
          modules, security controls, budget, and timeline are BriefReady proposals or planning
          estimates unless the client has confirmed them in writing.
        </p>
      </div>
      <footer className="a4-running-foot">
        <span>{document.footerNote}</span>
        <span className="page-no">
          Page {pageNumber} of {totalPages}
        </span>
      </footer>
    </article>
  );
}

export function ContentPage({
  document,
  section,
  showHeading,
  children,
  pageNumber,
  totalPages,
}: {
  document: ReportDocument;
  section: ReportSection;
  showHeading: boolean;
  children: ReactNode;
  pageNumber: number;
  totalPages: number;
}): ReactElement {
  return (
    <article
      className="a4-page"
      aria-label={`${section.title} — page ${pageNumber}`}
      data-export-page
    >
      <header className="a4-running-head">
        <strong>BriefReady</strong>
        <span>
          {section.number}. {section.title}
        </span>
      </header>
      <div className="a4-content">
        {showHeading ? <SectionHeading section={section} /> : null}
        {children}
      </div>
      <footer className="a4-running-foot">
        <span>{document.footerNote}</span>
        <span className="page-no">
          Page {pageNumber} of {totalPages}
        </span>
      </footer>
    </article>
  );
}
