import {
  AlignmentType,
  BorderStyle,
  Document,
  Footer,
  Header,
  PageNumber,
  PageOrientation,
  PageBreak,
  Packer,
  Paragraph,
  ShadingType,
  Table,
  TableCell,
  TableLayoutType,
  TableRow,
  TextRun,
  VerticalAlign,
  WidthType,
  type IFontAttributesProperties,
} from 'docx';
import type { ReportBlock, ReportDocument, ReportOrientation } from '../types/report.js';

const FONT: IFontAttributesProperties = {
  ascii: 'Calibri',
  hAnsi: 'Calibri',
  cs: 'Nirmala UI',
  eastAsia: 'Nirmala UI',
};

const INK = '1B1F24';
const MUTED = '55606B';
const ACCENT = '0F766E';
const LINE = 'D8DEE5';
const HEADER_FILL = 'F1F5F4';
const TONE = {
  info: { fill: 'F0FDFA', border: '0F766E' },
  warning: { fill: 'FFFBEB', border: 'B45309' },
  success: { fill: 'F0FDF4', border: '15803D' },
} as const;

const PAGE = {
  width: 11906,
  height: 16838,
  margin: { top: 1134, right: 1134, bottom: 1134, left: 1134, header: 567, footer: 567 },
};

const border = (color = LINE) => ({ style: BorderStyle.SINGLE, size: 4, color });
const tableBorders = {
  top: border(),
  bottom: border(),
  left: border(),
  right: border(),
  insideHorizontal: border(),
  insideVertical: border(),
};

function run(
  text: string,
  options: { bold?: boolean; size?: number; color?: string; italics?: boolean } = {},
): TextRun {
  return new TextRun({
    text,
    font: FONT,
    bold: options.bold,
    italics: options.italics,
    size: options.size ?? 20,
    color: options.color ?? INK,
  });
}

function paragraph(
  text: string,
  options: {
    bold?: boolean;
    size?: number;
    color?: string;
    italics?: boolean;
    alignment?: (typeof AlignmentType)[keyof typeof AlignmentType];
    spacingBefore?: number;
    spacingAfter?: number;
    keepNext?: boolean;
    pageBreakBefore?: boolean;
    indentLeft?: number;
    hanging?: number;
  } = {},
): Paragraph {
  return new Paragraph({
    alignment: options.alignment,
    keepNext: options.keepNext,
    pageBreakBefore: options.pageBreakBefore,
    spacing: {
      before: options.spacingBefore ?? 0,
      after: options.spacingAfter ?? 120,
      line: 288,
    },
    indent:
      options.indentLeft !== undefined
        ? { left: options.indentLeft, hanging: options.hanging }
        : undefined,
    children: [
      run(text, {
        bold: options.bold,
        size: options.size,
        color: options.color,
        italics: options.italics,
      }),
    ],
  });
}

function cell(
  value: string,
  options: {
    header?: boolean;
    width?: number;
    tone?: { fill: string; border: string };
  } = {},
): TableCell {
  const lines = value.split(/\r?\n/);
  return new TableCell({
    width: options.width
      ? { size: options.width, type: WidthType.PERCENTAGE }
      : undefined,
    shading: options.header
      ? { fill: HEADER_FILL, type: ShadingType.CLEAR }
      : options.tone
        ? { fill: options.tone.fill, type: ShadingType.CLEAR }
        : undefined,
    verticalAlign: VerticalAlign.CENTER,
    margins: { top: 70, bottom: 70, left: 90, right: 90 },
    children: lines.map(
      (line) =>
        new Paragraph({
          spacing: { before: 0, after: 0, line: 252 },
          children: [
            run(line, {
              bold: options.header,
              size: options.header ? 18 : 18,
              color: options.header ? MUTED : INK,
            }),
          ],
        }),
    ),
  });
}

function tableBlock(
  block: Extract<ReportBlock, { kind: 'table' }>,
  contentWidthTwips: number,
): (Table | Paragraph)[] {
  const width = (index: number): number => {
    if (block.widths && block.widths.length === block.columns.length) {
      return block.widths[index] ?? 0;
    }
    return Math.round(100 / block.columns.length);
  };
  const columnWidths = block.columns.map((_, index) =>
    Math.max(400, Math.round((contentWidthTwips * width(index)) / 100)),
  );
  const headerRow = new TableRow({
    tableHeader: true,
    cantSplit: true,
    children: block.columns.map((column, index) =>
      cell(column, { header: true, width: width(index) }),
    ),
  });
  const bodyRows = block.rows.map(
    (row) =>
      new TableRow({
        cantSplit: true,
        children: block.columns.map((_, index) =>
          cell(row[index] ?? '', { width: width(index) }),
        ),
      }),
  );
  const parts: (Table | Paragraph)[] = [];
  if (block.caption) {
    parts.push(paragraph(block.caption, { size: 17, color: MUTED, italics: true, spacingAfter: 60 }));
  }
  parts.push(
    new Table({
      rows: [headerRow, ...bodyRows],
      width: { size: 100, type: WidthType.PERCENTAGE },
      columnWidths,
      layout: TableLayoutType.FIXED,
      borders: tableBorders,
    }),
  );
  if (block.continued) {
    parts.push(paragraph('(continued)', { size: 16, color: MUTED, italics: true, spacingAfter: 120 }));
  }
  return parts;
}

function calloutBlock(block: Extract<ReportBlock, { kind: 'callout' }>): Table {
  const tone = TONE[block.tone];
  return new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    borders: {
      top: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
      bottom: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
      right: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
      left: { style: BorderStyle.SINGLE, size: 18, color: tone.border },
      insideHorizontal: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
      insideVertical: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
    },
    rows: [
      new TableRow({
        cantSplit: true,
        children: [
          new TableCell({
            shading: { fill: tone.fill, type: ShadingType.CLEAR },
            margins: { top: 120, bottom: 120, left: 160, right: 160 },
            children: [
              ...(block.title
                ? [
                    new Paragraph({
                      spacing: { before: 0, after: 60 },
                      children: [run(block.title, { bold: true, size: 19, color: tone.border })],
                    }),
                  ]
                : []),
              new Paragraph({
                spacing: { before: 0, after: 0, line: 276 },
                children: [run(block.text, { size: 18, color: INK })],
              }),
            ],
          }),
        ],
      }),
    ],
  });
}

function kvBlock(block: Extract<ReportBlock, { kind: 'kv' }>): Table {
  return new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    columnWidths: [3000, 6638],
    layout: TableLayoutType.FIXED,
    borders: tableBorders,
    rows: block.rows.map(
      (row) =>
        new TableRow({
          cantSplit: true,
          children: [
            cell(row.label, { header: true, width: 31 }),
            cell(row.value, { width: 69 }),
          ],
        }),
    ),
  });
}

function blockToDocx(
  block: ReportBlock,
  contentWidthTwips: number,
): (Paragraph | Table)[] {
  switch (block.kind) {
    case 'paragraph':
      return [paragraph(block.text, { spacingAfter: 140 })];
    case 'subheading':
      return [
        paragraph(block.text, {
          bold: true,
          size: 23,
          color: ACCENT,
          spacingBefore: 180,
          spacingAfter: 80,
          keepNext: true,
        }),
      ];
    case 'bullets':
      return block.items.map(
        (item, index) =>
          new Paragraph({
            spacing: { before: 0, after: 70, line: 276 },
            indent: { left: 360, hanging: 200 },
            children: [
              run(block.ordered ? `${(block.start ?? 0) + index + 1}.  ` : '•  ', {
                size: 20,
                color: ACCENT,
              }),
              run(item, { size: 19 }),
            ],
          }),
      );
    case 'table':
      return tableBlock(block, contentWidthTwips);
    case 'callout':
      return [calloutBlock(block), paragraph('', { spacingAfter: 80 })];
    case 'kv':
      return [kvBlock(block), paragraph('', { spacingAfter: 80 })];
    case 'section-heading':
      return [];
    default:
      return [];
  }
}

export async function buildReportDocx(
  document: ReportDocument,
  orientation: ReportOrientation = 'portrait',
): Promise<Blob> {
  const landscape = orientation === 'landscape';
  const contentWidthTwips = landscape
    ? PAGE.height - PAGE.margin.left - PAGE.margin.right
    : PAGE.width - PAGE.margin.left - PAGE.margin.right;

  const cover: (Paragraph | Table)[] = [
    new Paragraph({ spacing: { before: 900, after: 0 }, children: [] }),
    paragraph('BRIEFREADY', { bold: true, size: 22, color: ACCENT, spacingAfter: 220 }),
    paragraph(document.title, { bold: true, size: 52, color: INK, spacingAfter: 120 }),
    paragraph(document.subtitle, { size: 26, color: MUTED, spacingAfter: 260 }),
    new Table({
      width: { size: 100, type: WidthType.PERCENTAGE },
      columnWidths: [2600, contentWidthTwips - 2600],
      layout: TableLayoutType.FIXED,
      borders: {
        top: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
        bottom: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
        left: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
        right: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
        insideHorizontal: border(),
        insideVertical: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
      },
      rows: [
        ['Prepared for', document.preparedFor],
        ['Prepared by', document.preparedBy],
        ['Date', document.date],
        ['Version', document.version],
        ['Analysis', document.modeLabel],
      ].map(
        ([label, value]) =>
          new TableRow({
            cantSplit: true,
            children: [
              cell(label!, { width: 24, header: true }),
              cell(value!, { width: 76 }),
            ],
          }),
      ),
    }),
    new Paragraph({ spacing: { before: 300, after: 0 }, children: [] }),
    calloutBlock({
      kind: 'callout',
      tone: 'info',
      title: 'Important',
      text: document.disclaimer,
    }),
    new Paragraph({ children: [new PageBreak()] }),
  ];

  const body: (Paragraph | Table)[] = [];
  document.sections.forEach((section, index) => {
    body.push(
      paragraph(`${section.number}. ${section.title}`, {
        bold: true,
        size: 34,
        color: ACCENT,
        spacingBefore: index === 0 ? 0 : 240,
        spacingAfter: 180,
        keepNext: true,
        pageBreakBefore: index > 0,
      }),
    );
    section.blocks.forEach((block) => {
      body.push(...blockToDocx(block, contentWidthTwips));
    });
  });

  const header = new Header({
    children: [
      new Paragraph({
        alignment: AlignmentType.LEFT,
        spacing: { after: 0 },
        children: [
          run('BRIEFREADY', { bold: true, size: 16, color: ACCENT }),
          run(`   ·   ${document.title}`, { size: 16, color: MUTED }),
        ],
      }),
    ],
  });
  const footer = new Footer({
    children: [
      new Paragraph({
        alignment: AlignmentType.LEFT,
        spacing: { after: 0 },
        children: [
          run(`${document.footerNote}   ·   Page `, { size: 16, color: MUTED }),
          new TextRun({ children: [PageNumber.CURRENT], font: FONT, size: 16, color: MUTED }),
          run(' of ', { size: 16, color: MUTED }),
          new TextRun({ children: [PageNumber.TOTAL_PAGES], font: FONT, size: 16, color: MUTED }),
        ],
      }),
    ],
  });

  const doc = new Document({
    creator: 'BriefReady',
    title: document.title,
    description: document.subtitle,
    subject: document.subtitle,
    sections: [
      {
        properties: {
          titlePage: true,
          page: {
            size: {
              // The docx library swaps width/height itself for landscape, so pass
              // the logical page dimensions and let orientation do the rotation.
              width: PAGE.width,
              height: PAGE.height,
              orientation: landscape ? PageOrientation.LANDSCAPE : PageOrientation.PORTRAIT,
            },
            margin: PAGE.margin,
          },
        },
        headers: { default: header, first: new Header({ children: [new Paragraph('')] }) },
        footers: { default: footer, first: new Footer({ children: [new Paragraph('')] }) },
        children: [...cover, ...body],
      },
    ],
  });

  return Packer.toBlob(doc);
}
