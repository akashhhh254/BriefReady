import { describe, expect, it } from 'vitest';
import {
  addListItem,
  briefToJson,
  buildBriefDraft,
  buildBriefMarkdown,
  isSectionEdited,
  NOT_SPECIFIED,
  removeListItem,
  updateList,
} from './brief.js';
import { makeAnalysis } from '../test/fixtures.js';

describe('brief utilities', () => {
  it('creates an editable draft from the analysis without inventing assumptions', () => {
    const analysis = makeAnalysis();
    const draft = buildBriefDraft(analysis);

    expect(draft.projectTitle).toBe(analysis.projectTitle);
    expect(draft.assumptions).toEqual([]);
    expect(draft.confirmedRequirements).toHaveLength(2);
    expect(draft.confirmedRequirements[0]).toContain('Exact evidence');
    expect(draft.confirmedRequirements[0]).toContain(analysis.requirements[0]!.evidence!);
    expect(draft.deliverables.every((deliverable) => deliverable.checked === false)).toBe(true);
    expect(draft.unresolvedQuestions).toHaveLength(analysis.clientQuestions.length);
  });

  it('builds Markdown with exact evidence and explicit pending decisions', () => {
    const draft = buildBriefDraft(makeAnalysis());
    const markdown = buildBriefMarkdown(draft);

    expect(markdown).toContain('# E-commerce Website for a Clothing Business');
    expect(markdown).toContain('## Confirmed requirements');
    expect(markdown).toContain('I need a modern e-commerce website for my clothing business.');
    expect(markdown).toContain('## Pending decisions');
    expect(markdown).toContain('Budget — awaiting client confirmation.');
    expect(markdown).toContain('proposed — awaiting client confirmation');
    expect(markdown).toContain('## Assumptions');
    expect(markdown).toContain(NOT_SPECIFIED);
  });

  it('marks empty sections as not specified rather than inventing content', () => {
    const draft = buildBriefDraft(makeAnalysis());
    draft.targetUsers = [];
    const markdown = buildBriefMarkdown(draft);
    expect(markdown).toContain(NOT_SPECIFIED);
  });

  it('detects edited sections against the generated original', () => {
    const original = buildBriefDraft(makeAnalysis());
    const edited = { ...original, objectives: [...original.objectives, 'New objective'] };

    expect(isSectionEdited(edited, original, 'objectives')).toBe(true);
    expect(isSectionEdited(edited, original, 'risks')).toBe(false);
  });

  it('provides immutable list helpers for the editor', () => {
    const items = ['one', 'two'];
    expect(updateList(items, 1, 'changed')).toEqual(['one', 'changed']);
    expect(items).toEqual(['one', 'two']);
    expect(removeListItem(items, 0)).toEqual(['two']);
    expect(addListItem(items, 'three')).toEqual(['one', 'two', 'three']);
  });

  it('serialises the draft as JSON', () => {
    const draft = buildBriefDraft(makeAnalysis());
    const parsed = JSON.parse(briefToJson(draft)) as typeof draft;
    expect(parsed.projectTitle).toBe(draft.projectTitle);
    expect(parsed.deliverables).toHaveLength(2);
  });
});
