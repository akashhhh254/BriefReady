import type {
  Analysis,
  AnalysisRecord,
  AnalyzeResponse,
  PublicConfig,
  ValidationSummary,
} from '../types/analysis.js';

export const SAMPLE_INPUT =
  'I need a modern e-commerce website for my clothing business. It should be fast and user-friendly. Complete it as soon as possible.';

export const SAMPLE_EVIDENCE = 'I need a modern e-commerce website for my clothing business.';

export const mockConfig: PublicConfig = {
  appName: 'BriefReady',
  tagline: 'Turn vague ideas into clear project briefs.',
  mode: 'rules',
  provider: 'rules',
  model: 'briefready-rules-v1',
  aiConfigured: true,
  maxInputChars: 50_000,
  disclosure:
    'Development mode uses a deterministic rule-based analyzer on the BriefReady server. No external AI request is made.',
  features: { evidenceValidation: true, editableBrief: true, persistentStorage: false },
};

export function makeAnalysis(): Analysis {
  return {
    projectTitle: 'E-commerce Website for a Clothing Business',
    projectOverview:
      'The client is requesting an e-commerce website for a clothing business. Several details remain unclear or missing.',
    requirements: [
      {
        id: 'req-1',
        title: 'Project type: E-commerce website',
        description: 'The client explicitly requested an e-commerce website.',
        category: 'confirmed',
        evidence: SAMPLE_EVIDENCE,
        confidence: 'high',
        priority: 'high',
        reason: 'The project type is explicitly stated in the request.',
        evidenceStatus: 'verified',
        sourcePosition: { start: 0, end: SAMPLE_EVIDENCE.length },
        flags: ['explicit'],
      },
      {
        id: 'req-2',
        title: 'Business domain: Clothing',
        description: 'The client identified the business as a clothing business.',
        category: 'confirmed',
        evidence: SAMPLE_EVIDENCE,
        confidence: 'high',
        priority: 'medium',
        reason: 'The business domain is explicitly stated in the request.',
        evidenceStatus: 'verified',
        sourcePosition: { start: 0, end: SAMPLE_EVIDENCE.length },
        flags: ['explicit'],
      },
      {
        id: 'req-3',
        title: 'Performance expectations ("fast")',
        description: 'The request asks for speed without a measurable target.',
        category: 'unclear',
        evidence: 'It should be fast and user-friendly.',
        confidence: 'low',
        priority: 'high',
        reason: 'Performance cannot be verified without a target.',
        evidenceStatus: 'verified',
        flags: ['vague-requirement'],
      },
      {
        id: 'req-4',
        title: 'Design direction ("modern")',
        description: 'The design direction is subjective.',
        category: 'unclear',
        evidence: 'I need a modern e-commerce website for my clothing business.',
        confidence: 'low',
        priority: 'medium',
        reason: 'Design references are needed.',
        evidenceStatus: 'verified',
        flags: ['vague-requirement'],
      },
      {
        id: 'req-5',
        title: 'Budget',
        description: 'No budget is stated in the request.',
        category: 'missing',
        evidence: null,
        confidence: null,
        priority: 'high',
        reason: 'Budget determines feasible scope.',
        evidenceStatus: 'not_applicable',
        flags: ['not-stated'],
      },
      {
        id: 'req-6',
        title: 'Payment methods',
        description: 'No payment methods are stated.',
        category: 'missing',
        evidence: null,
        confidence: null,
        priority: 'high',
        reason: 'Payment requirements affect checkout scope.',
        evidenceStatus: 'not_applicable',
        flags: ['not-stated'],
      },
    ],
    clientQuestions: [
      {
        id: 'question-1',
        question: 'What is the approximate budget range for this project?',
        relatedRequirementId: 'req-5',
        priority: 'high',
        reason: 'Budget is required before scope can be recommended.',
      },
      {
        id: 'question-2',
        question: 'Which payment methods and currencies should the store support?',
        relatedRequirementId: 'req-6',
        priority: 'high',
        reason: 'Payment options must be agreed before checkout work.',
      },
      {
        id: 'question-3',
        question: 'What performance targets should the solution meet?',
        relatedRequirementId: 'req-3',
        priority: 'medium',
        reason: 'Measurable targets are required to design performance.',
      },
    ],
    deliverables: [
      {
        id: 'deliverable-1',
        title: 'Online store website',
        description: 'The primary deliverable explicitly requested by the client.',
        status: 'confirmed',
        priority: 'high',
        sourceRequirementId: 'req-1',
      },
      {
        id: 'deliverable-2',
        title: 'Payment integration',
        description: 'Checkout and payment processing, pending provider confirmation.',
        status: 'proposed',
        priority: 'high',
        sourceRequirementId: 'req-6',
      },
    ],
    brief: {
      objectives: ['Define and deliver the requested e-commerce website.'],
      targetUsers: [],
      confirmedScope: ['Project type: E-commerce website', 'Business domain: Clothing'],
      technicalRequirements: [],
      constraints: [],
      dependencies: [],
      risks: ['Budget is not defined, which blocks accurate estimation.'],
      pendingDecisions: ['Budget — awaiting client confirmation.'],
      assumptions: [],
    },
  };
}

export const mockValidation: ValidationSummary = {
  counts: { confirmed: 2, unclear: 2, missing: 2 },
  evidence: { verified: 4, rejected: 0, notApplicable: 2 },
  priorities: { high: 4, medium: 2, low: 0 },
  duplicateQuestionsRemoved: 0,
  warnings: [],
};

export const mockMeta = {
  mode: 'rules' as const,
  provider: 'rules',
  model: 'briefready-rules-v1',
  generatedAt: '2026-12-11T10:00:00.000Z',
  durationMs: 24,
  disclaimer:
    'Rule-based development mode. This deterministic analysis detects explicit facts and common gaps.',
};

export function makeResponse(overrides?: Partial<AnalyzeResponse>): AnalyzeResponse {
  return {
    analysis: makeAnalysis(),
    validation: mockValidation,
    meta: mockMeta,
    ...overrides,
  };
}

export function makeRecord(overrides?: Partial<AnalysisRecord>): AnalysisRecord {
  return {
    id: 'test-analysis-1',
    createdAt: '2026-12-11T10:00:00.000Z',
    input: SAMPLE_INPUT,
    analysis: makeAnalysis(),
    validation: mockValidation,
    meta: mockMeta,
    ...overrides,
  };
}

export function seedSession(records: AnalysisRecord[]): void {
  window.sessionStorage.setItem('briefready:analyses:v1', JSON.stringify(records));
}
