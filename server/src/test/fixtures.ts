import type { Analysis } from '../validators/analysis.js';

export const SAMPLE_INPUT =
  'I need a modern e-commerce website for my clothing business. It should be fast and user-friendly. Complete it as soon as possible.';

export const SAMPLE_EVIDENCE = 'I need a modern e-commerce website for my clothing business.';

export function makeAnalysis(): Analysis {
  return {
    projectTitle: 'E-commerce Website for a Clothing Business',
    projectOverview: 'The client is requesting an e-commerce website for a clothing business.',
    requirements: [
      {
        id: 'req-1',
        title: 'Project type: E-commerce website',
        description: 'The client explicitly requested an e-commerce website.',
        category: 'confirmed',
        evidence: SAMPLE_EVIDENCE,
        confidence: 'high',
        priority: 'high',
        reason: 'The project type is explicitly stated.',
        flags: ['explicit'],
      },
      {
        id: 'req-2',
        title: 'Budget',
        description: 'No budget is stated.',
        category: 'missing',
        evidence: null,
        confidence: null,
        priority: 'high',
        reason: 'Budget is required for scope.',
        flags: ['not-stated'],
      },
    ],
    clientQuestions: [
      {
        id: 'question-1',
        question: 'What is the approximate budget range for this project?',
        relatedRequirementId: 'req-2',
        priority: 'high',
        reason: 'Budget is required before scope can be recommended.',
      },
    ],
    deliverables: [
      {
        id: 'deliverable-1',
        title: 'Online store website',
        description: 'The primary requested deliverable.',
        status: 'confirmed',
        priority: 'high',
        sourceRequirementId: 'req-1',
      },
      {
        id: 'deliverable-2',
        title: 'Payment integration',
        description: 'Pending confirmation of payment providers.',
        status: 'proposed',
        priority: 'high',
        sourceRequirementId: 'req-2',
      },
    ],
    brief: {
      objectives: ['Define and deliver the requested e-commerce website.'],
      targetUsers: [],
      confirmedScope: ['Project type: E-commerce website'],
      technicalRequirements: [],
      constraints: [],
      dependencies: [],
      risks: ['Budget is not defined.'],
      pendingDecisions: ['Budget — awaiting client confirmation.'],
      assumptions: [],
    },
  };
}
