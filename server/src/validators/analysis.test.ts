import { describe, expect, it } from 'vitest';
import { makeAnalysis } from '../test/fixtures.js';
import { analysisSchema, analyzeRequestSchema } from './analysis.js';

describe('analysis schema', () => {
  it('accepts a well-formed analysis', () => {
    expect(analysisSchema.safeParse(makeAnalysis()).success).toBe(true);
  });

  it('rejects unsupported categories', () => {
    const analysis = makeAnalysis() as unknown as Record<string, unknown>;
    const requirements = analysis.requirements as Array<Record<string, unknown>>;
    requirements[0]!.category = 'assumed';
    expect(analysisSchema.safeParse(analysis).success).toBe(false);
  });

  it('rejects missing requirements with confidence', () => {
    const analysis = makeAnalysis();
    analysis.requirements[1]!.confidence = 'high';
    expect(analysisSchema.safeParse(analysis).success).toBe(false);
  });

  it('rejects missing requirements with evidence', () => {
    const analysis = makeAnalysis();
    analysis.requirements[1]!.evidence = 'Some quotation';
    expect(analysisSchema.safeParse(analysis).success).toBe(false);
  });

  it('rejects confirmed requirements without confidence', () => {
    const analysis = makeAnalysis();
    analysis.requirements[0]!.confidence = null;
    expect(analysisSchema.safeParse(analysis).success).toBe(false);
  });

  it('rejects duplicate requirement ids', () => {
    const analysis = makeAnalysis();
    analysis.requirements[1]!.id = analysis.requirements[0]!.id;
    analysis.clientQuestions[0]!.relatedRequirementId = analysis.requirements[0]!.id;
    expect(analysisSchema.safeParse(analysis).success).toBe(false);
  });

  it('rejects questions referencing unknown requirements', () => {
    const analysis = makeAnalysis();
    analysis.clientQuestions[0]!.relatedRequirementId = 'does-not-exist';
    expect(analysisSchema.safeParse(analysis).success).toBe(false);
  });

  it('rejects empty and oversized analyze requests', () => {
    expect(analyzeRequestSchema.safeParse({ input: '   ' }).success).toBe(false);
    expect(analyzeRequestSchema.safeParse({ input: 'a'.repeat(50_001) }).success).toBe(false);
    expect(analyzeRequestSchema.safeParse({ input: 'A valid request.' }).success).toBe(true);
  });
});
