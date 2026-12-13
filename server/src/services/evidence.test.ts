import { describe, expect, it } from 'vitest';
import { SAMPLE_EVIDENCE, SAMPLE_INPUT, makeAnalysis } from '../test/fixtures.js';
import { findEvidenceInSource, normalizeForComparison, validateAnalysis } from './evidence.js';

describe('evidence validation', () => {
  it('accepts exact evidence from the original request', () => {
    const check = findEvidenceInSource(SAMPLE_INPUT, 'I need a modern e-commerce website');
    expect(check.found).toBe(true);
    expect(check.position?.start).toBe(0);
  });

  it('normalizes whitespace and case but not wording', () => {
    expect(
      findEvidenceInSource(
        'I need a modern  e-commerce\nwebsite for my clothing business.',
        'i need a modern e-commerce website',
      ).found,
    ).toBe(true);
    expect(
      findEvidenceInSource(SAMPLE_INPUT, 'I need an online retail store for my clothing business').found,
    ).toBe(false);
  });

  it('normalizes text for comparison', () => {
    expect(normalizeForComparison('  Fast   AND\nreliable  ')).toBe('fast and reliable');
  });

  it('reclassifies a confirmed requirement with invented evidence', () => {
    const analysis = makeAnalysis();
    analysis.requirements[0]!.evidence = 'I need a luxury fashion marketplace in Paris.';
    const result = validateAnalysis(SAMPLE_INPUT, analysis);
    const requirement = result.analysis.requirements.find((item) => item.id === 'req-1');

    expect(requirement?.category).toBe('unclear');
    expect(requirement?.confidence).toBe('low');
    expect(requirement?.evidence).toBeNull();
    expect(requirement?.evidenceStatus).toBe('unverified');
    expect(requirement?.flags).toContain('evidence-rejected');
    expect(result.summary.warnings.join(' ')).toMatch(/invented evidence/i);
  });

  it('reclassifies a confirmed requirement with no evidence', () => {
    const analysis = makeAnalysis();
    analysis.requirements[0]!.evidence = null;
    const result = validateAnalysis(SAMPLE_INPUT, analysis);
    const requirement = result.analysis.requirements.find((item) => item.id === 'req-1');

    expect(requirement?.category).toBe('unclear');
    expect(requirement?.evidenceStatus).toBe('missing');
    expect(requirement?.flags).toContain('evidence-missing');
  });

  it('never attaches evidence to missing requirements', () => {
    const analysis = makeAnalysis();
    analysis.requirements[1]!.evidence = SAMPLE_EVIDENCE;
    const result = validateAnalysis(SAMPLE_INPUT, analysis);
    const missing = result.analysis.requirements.find((item) => item.id === 'req-2');

    expect(missing?.category).toBe('missing');
    expect(missing?.evidence).toBeNull();
    expect(missing?.confidence).toBeNull();
    expect(missing?.evidenceStatus).toBe('not_applicable');
  });

  it('downgrades a confirmed deliverable that is not backed by verified evidence', () => {
    const analysis = makeAnalysis();
    analysis.requirements[0]!.evidence = 'Invented quotation that is not in the request.';
    const result = validateAnalysis(SAMPLE_INPUT, analysis);
    const deliverable = result.analysis.deliverables.find((item) => item.id === 'deliverable-1');

    expect(deliverable?.status).toBe('proposed');
    expect(deliverable?.flags).toContain('awaiting-confirmation');
  });

  it('deduplicates questions and sorts them by priority', () => {
    const analysis = makeAnalysis();
    analysis.clientQuestions = [
      {
        id: 'question-1',
        question: 'What is your budget?',
        relatedRequirementId: 'req-2',
        priority: 'low',
        reason: 'Budget matters.',
      },
      {
        id: 'question-2',
        question: 'What is your budget?',
        relatedRequirementId: 'req-2',
        priority: 'high',
        reason: 'Budget matters more.',
      },
      {
        id: 'question-3',
        question: 'What is the launch date?',
        relatedRequirementId: 'req-2',
        priority: 'medium',
        reason: 'Timing matters.',
      },
    ];
    const result = validateAnalysis(SAMPLE_INPUT, analysis);

    expect(result.analysis.clientQuestions).toHaveLength(2);
    expect(result.analysis.clientQuestions[0]?.priority).toBe('high');
    expect(result.analysis.clientQuestions[1]?.priority).toBe('medium');
    expect(result.summary.duplicateQuestionsRemoved).toBe(1);
  });
});
