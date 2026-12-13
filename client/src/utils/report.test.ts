import { describe, expect, it } from 'vitest';
import { makeAnalysis, mockMeta } from '../test/fixtures.js';
import {
  REPORT_SECTION_IDS,
  REPORT_SECTION_TITLES,
  type ReportBlock,
  type ReportSection,
} from '../types/report.js';
import { paginate, type FlowEntry } from '../report/pagination.js';
import {
  buildReportDraft,
  fillMissingReportFields,
  normalizeReportDraft,
} from './reportDefaults.js';
import { buildReportDocument, reportSummary } from './reportDocument.js';
import { reportToMarkdown } from './reportMarkdown.js';

const createdAt = '2026-12-11T10:00:00.000Z';

function documentForAnalysis() {
  const analysis = makeAnalysis();
  const draft = buildReportDraft(analysis);
  return {
    analysis,
    draft,
    document: buildReportDocument({ draft, meta: mockMeta, createdAt }),
  };
}

function sectionById(sections: ReportSection[], index: number): ReportSection {
  const section = sections[index];
  if (!section) throw new Error(`Missing section ${index}`);
  return section;
}

describe('report document', () => {
  it('renders exactly the 20 required sections in the required order', () => {
    const { document } = documentForAnalysis();

    expect(document.sections).toHaveLength(20);
    expect(document.sections.map((section) => section.id)).toEqual([...REPORT_SECTION_IDS]);
    expect(document.sections.map((section) => section.title)).toEqual([...REPORT_SECTION_TITLES]);
    expect(document.sections.map((section) => section.number)).toEqual(
      Array.from({ length: 20 }, (_, index) => index + 1),
    );
  });

  it('keeps confirmed evidence and missing reasons in separate tables', () => {
    const { document, draft } = documentForAnalysis();

    const confirmed = sectionById(document.sections, 3);
    const confirmedTable = confirmed.blocks.find(
      (block): block is Extract<ReportBlock, { kind: 'table' }> => block.kind === 'table',
    );
    expect(confirmedTable?.columns).toContain('Verbatim client evidence');
    expect(confirmedTable?.rows[0]?.[3]).toContain(draft.confirmedRequirements[0]!.evidence);

    const missing = sectionById(document.sections, 4);
    const missingTable = missing.blocks.find(
      (block): block is Extract<ReportBlock, { kind: 'table' }> => block.kind === 'table',
    );
    expect(missingTable?.columns).toContain('Why it matters');
    expect(String(missingTable?.rows[0]?.[2])).toBe(draft.missingRequirements[0]!.reason);
    expect(missingTable?.columns).not.toContain('Verbatim client evidence');
  });

  it('labels architecture and estimates as proposed, not confirmed', () => {
    const { document } = documentForAnalysis();

    const architecture = sectionById(document.sections, 8);
    expect(
      architecture.blocks.some(
        (block) => block.kind === 'callout' && block.title === 'Recommendation, not a confirmed decision',
      ),
    ).toBe(true);
    const table = architecture.blocks.find(
      (block): block is Extract<ReportBlock, { kind: 'table' }> => block.kind === 'table',
    );
    expect(table?.rows.every((row) => row[2] === 'Proposed')).toBe(true);

    const budget = sectionById(document.sections, 18);
    expect(
      budget.blocks.some(
        (block) => block.kind === 'callout' && block.title === 'Estimate — not a quotation',
      ),
    ).toBe(true);
    expect(JSON.stringify(budget.blocks)).toContain('planning estimate');
  });

  it('surfaces ambiguous requirements and client questions in section 15', () => {
    const { document, draft } = documentForAnalysis();
    const clarify = sectionById(document.sections, 14);
    const text = JSON.stringify(clarify.blocks);

    expect(clarify.title).toBe('Client Clarification Questions');
    expect(text).toContain('present but ambiguous');
    if (draft.clarifyRequirements[0]) {
      const escapedTitle = JSON.stringify(draft.clarifyRequirements[0].title).slice(1, -1);
      expect(text).toContain(escapedTitle);
    }
    expect(text).toContain('Questions to send to the client');
  });

  it('summarizes counts without changing the analysis', () => {
    const { draft } = documentForAnalysis();
    const summary = reportSummary(draft);
    expect(summary.sections).toBe(20);
    expect(summary.confirmed).toBe(draft.confirmedRequirements.length);
    expect(summary.questions).toBe(draft.clientQuestions.length);
  });
});

describe('report draft editing', () => {
  it('preserves stored edits and fills only fields that are absent', () => {
    const { analysis, draft } = documentForAnalysis();
    const edited = {
      ...draft,
      projectTitle: 'Edited title',
      executiveSummary: 'Edited summary',
    };

    const normalized = normalizeReportDraft(edited, analysis);
    expect(normalized.projectTitle).toBe('Edited title');
    expect(normalized.executiveSummary).toBe('Edited summary');
    expect(normalized.finalBrief).toBe(draft.finalBrief);

    const filled = fillMissingReportFields(
      { ...normalized, projectTitle: '   ', executiveSummary: '' },
      analysis,
    );
    expect(filled.projectTitle).toBe(draft.projectTitle);
    expect(filled.executiveSummary).toBe(draft.executiveSummary);
    expect(filled.projectOverview).toBe(draft.projectOverview);
  });

  it('keeps user deletions instead of silently regenerating items', () => {
    const { analysis, draft } = documentForAnalysis();
    const normalized = normalizeReportDraft(
      { ...draft, confirmedRequirements: [], assumptions: [] },
      analysis,
    );
    expect(normalized.confirmedRequirements).toEqual([]);
    expect(normalized.assumptions).toEqual([]);
  });
});

describe('report markdown', () => {
  it('contains all 20 section headings and the confirmed/estimate warnings', () => {
    const { document } = documentForAnalysis();
    const markdown = reportToMarkdown(document);

    REPORT_SECTION_TITLES.forEach((title, index) => {
      expect(markdown).toContain(`## ${index + 1}. ${title}`);
    });
    expect(markdown).toContain('not a quotation');
    expect(markdown).toContain('Verbatim client evidence');
    expect(markdown).toContain('Client Clarification Questions');
  });
});

describe('A4 pagination', () => {
  const metrics = { contentHeight: 200, lineHeight: 12, charsPerLine: 80 };
  const section = { id: 'missing-requirements', number: 5, title: 'Missing Requirements' };

  it('splits a table between rows, never inside a row, with a repeated header', () => {
    const table: ReportBlock = {
      kind: 'table',
      columns: ['A', 'B'],
      rows: Array.from({ length: 5 }, (_, index) => [`row ${index + 1}`, 'x']),
    };
    const entries: FlowEntry[] = [
      { type: 'heading', key: 'heading', section, height: 60 },
      {
        type: 'block',
        key: 'table',
        section,
        block: table,
        info: {
          height: 280,
          table: { headerHeight: 30, rowHeights: [50, 50, 50, 50, 50], captionHeight: 0, continuedHeight: 0 },
        },
      },
    ];

    const result = paginate(entries, metrics);
    const tablePages = result.pages.flatMap((page) =>
      page.items
        .filter((item) => item.block.kind === 'table')
        .map((item) => item.block as Extract<ReportBlock, { kind: 'table' }>),
    );

    expect(tablePages.length).toBe(2);
    expect(tablePages.map((block) => block.rows.length)).toEqual([2, 3]);
    expect(tablePages.map((block) => block.rows.flat()[0])).toEqual(['row 1', 'row 3']);
    expect(tablePages[0]?.continued).toBe(false);
    expect(tablePages[1]?.continued).toBe(true);
    expect(result.sectionStarts[section.id]).toBe(3);
  });

  it('splits a list on item boundaries and keeps ordered numbering', () => {
    const bullets: ReportBlock = {
      kind: 'bullets',
      ordered: true,
      items: ['one', 'two', 'three', 'four', 'five'],
    };
    const entries: FlowEntry[] = [
      { type: 'heading', key: 'heading', section, height: 60 },
      {
        type: 'block',
        key: 'bullets',
        section,
        block: bullets,
        info: { height: 150, bulletItems: [30, 30, 30, 30, 30] },
      },
    ];

    const result = paginate(entries, metrics);
    const listPages = result.pages.flatMap((page) =>
      page.items
        .filter((item) => item.block.kind === 'bullets')
        .map((item) => item.block as Extract<ReportBlock, { kind: 'bullets' }>),
    );

    expect(listPages.flatMap((block) => block.items)).toEqual([
      'one',
      'two',
      'three',
      'four',
      'five',
    ]);
    expect(listPages.map((block) => block.start)).toEqual([0, 4]);
  });
});
