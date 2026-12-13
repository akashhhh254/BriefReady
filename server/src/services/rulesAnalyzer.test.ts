import { describe, expect, it } from 'vitest';
import { SAMPLE_INPUT } from '../test/fixtures.js';
import { validateAnalysis } from './evidence.js';
import { analyzeWithRules, splitSentences } from './rulesAnalyzer.js';

function analyze(input: string) {
  const generated = analyzeWithRules(input);
  return validateAnalysis(input, generated.analysis);
}

describe('rule-based analyzer', () => {
  it('splits sentences with source positions', () => {
    const sentences = splitSentences(SAMPLE_INPUT);
    expect(sentences).toHaveLength(3);
    expect(sentences[0]?.text).toBe('I need a modern e-commerce website for my clothing business.');
    expect(sentences[0]?.start).toBe(0);
  });

  it('classifies the reference e-commerce request correctly', () => {
    const result = analyze(SAMPLE_INPUT);
    const requirements = result.analysis.requirements;

    const confirmedTitles = requirements
      .filter((item) => item.category === 'confirmed')
      .map((item) => item.title);
    const unclearTitles = requirements
      .filter((item) => item.category === 'unclear')
      .map((item) => item.title.toLowerCase());
    const missingTitles = requirements
      .filter((item) => item.category === 'missing')
      .map((item) => item.title.toLowerCase());

    expect(confirmedTitles.some((title) => /project type: e-commerce website/i.test(title))).toBe(true);
    expect(confirmedTitles).toContain('Business domain: Clothing');
    expect(unclearTitles.some((title) => title.includes('design'))).toBe(true);
    expect(unclearTitles.some((title) => title.includes('performance'))).toBe(true);
    expect(unclearTitles.some((title) => title.includes('usability'))).toBe(true);
    expect(unclearTitles.some((title) => title.includes('deadline'))).toBe(true);
    expect(missingTitles).toContain('budget');
    expect(missingTitles).toContain('payment methods');
    expect(missingTitles).toContain('product catalogue');
    expect(missingTitles).toContain('shipping and fulfilment');
  });

  it('only marks evidence that is genuinely present as verified', () => {
    const result = analyze(SAMPLE_INPUT);
    for (const requirement of result.analysis.requirements) {
      if (requirement.category === 'confirmed') {
        expect(requirement.evidenceStatus).toBe('verified');
        expect(requirement.evidence).toBeTruthy();
        expect(SAMPLE_INPUT.toLowerCase()).toContain(requirement.evidence!.toLowerCase());
      }
      if (requirement.category === 'missing') {
        expect(requirement.evidence).toBeNull();
        expect(requirement.evidenceStatus).toBe('not_applicable');
      }
    }
  });

  it('does not invent confirmed facts for a vague request', () => {
    const input = 'Make me a good app.';
    const result = analyze(input);
    const confirmed = result.analysis.requirements.filter((item) => item.category === 'confirmed');

    // "app" is explicitly mentioned; nothing about purpose, users, or features is.
    expect(confirmed.every((item) => item.title.startsWith('Project type:'))).toBe(true);
    expect(
      result.analysis.requirements.some(
        (item) => item.category === 'unclear' && item.title.toLowerCase().includes('quality'),
      ),
    ).toBe(true);

    const missingTitles = result.analysis.requirements
      .filter((item) => item.category === 'missing')
      .map((item) => item.title.toLowerCase());
    expect(missingTitles).toContain('application purpose');
    expect(missingTitles).toContain('target users');
    expect(missingTitles).toContain('core features');
  });

  it('flags contradictory page structure requirements', () => {
    const input = 'Only one page and a separate page for every product.';
    const result = analyze(input);
    const conflict = result.analysis.requirements.find((item) => item.flags?.includes('conflict'));

    expect(conflict).toBeDefined();
    expect(conflict?.category).toBe('unclear');
    expect(conflict?.priority).toBe('high');
    expect(
      result.analysis.clientQuestions.some((question) =>
        /single-page|separate page/i.test(question.question),
      ),
    ).toBe(true);
  });

  it('extracts explicit features, budgets and deadlines without adding them to missing', () => {
    const input =
      'I need a booking website for my salon business with online payments. The budget is $5,000 and we must launch by March 2026.';
    const result = analyze(input);
    const titles = result.analysis.requirements.map((item) => item.title);
    const missing = result.analysis.requirements
      .filter((item) => item.category === 'missing')
      .map((item) => item.title.toLowerCase());

    expect(titles.some((title) => /feature: online payments/i.test(title))).toBe(true);
    expect(titles.some((title) => /budget: \$5,000/i.test(title))).toBe(true);
    expect(titles.some((title) => /deadline/i.test(title))).toBe(true);
    expect(missing).not.toContain('budget');
    expect(missing).not.toContain('launch date');
  });

  it('sorts questions by priority and never duplicates them', () => {
    const result = analyze(SAMPLE_INPUT);
    const priorities = result.analysis.clientQuestions.map((question) => question.priority);
    const rank = { high: 0, medium: 1, low: 2 } as const;
    const numeric = priorities.map((priority) => rank[priority]);
    expect(numeric).toEqual([...numeric].sort((a, b) => a - b));

    const normalized = result.analysis.clientQuestions.map((question) =>
      question.question.toLowerCase().replace(/[^a-z0-9 ]/g, ''),
    );
    expect(new Set(normalized).size).toBe(normalized.length);
  });

  it('keeps confirmed and proposed deliverables separate', () => {
    const result = analyze(SAMPLE_INPUT);
    const confirmed = result.analysis.deliverables.filter((item) => item.status === 'confirmed');
    const proposed = result.analysis.deliverables.filter((item) => item.status === 'proposed');

    expect(confirmed.some((item) => item.title === 'Online store website')).toBe(true);
    expect(proposed.length).toBeGreaterThan(0);
    for (const deliverable of confirmed) {
      expect(deliverable.sourceRequirementId).toBeTruthy();
    }
  });

  it('keeps assumptions empty rather than inventing them', () => {
    const result = analyze(SAMPLE_INPUT);
    expect(result.analysis.brief.assumptions).toEqual([]);
    expect(result.analysis.brief.pendingDecisions.length).toBeGreaterThan(0);
  });

  it('handles long input without truncation or crashing', () => {
    const input = `${SAMPLE_INPUT} ${'Additional context about the project. '.repeat(800)}`;
    expect(input.length).toBeGreaterThan(20_000);
    const result = analyze(input);
    expect(result.analysis.requirements.length).toBeGreaterThan(0);
  });
});
