import { z } from 'zod';
import { env } from '../config/env.js';

export const categorySchema = z.enum(['confirmed', 'unclear', 'missing']);
export const confidenceSchema = z.enum(['high', 'medium', 'low']);
export const prioritySchema = z.enum(['high', 'medium', 'low']);
export const evidenceStatusSchema = z.enum([
  'verified',
  'unverified',
  'missing',
  'not_applicable',
]);

const identifier = z.string().trim().min(1).max(120);
const shortText = z.string().trim().min(1).max(300);
const mediumText = z.string().trim().min(1).max(2000);
const evidenceText = z.string().trim().max(5000);

export const sourcePositionSchema = z.object({
  start: z.number().int().nonnegative(),
  end: z.number().int().nonnegative(),
});

export const requirementSchema = z.object({
  id: identifier,
  title: shortText,
  description: mediumText,
  category: categorySchema,
  evidence: evidenceText.nullable(),
  confidence: confidenceSchema.nullable(),
  priority: prioritySchema,
  reason: z.string().trim().min(1).max(2000),
  evidenceStatus: evidenceStatusSchema.optional(),
  sourcePosition: sourcePositionSchema.nullable().optional(),
  flags: z.array(z.string().trim().min(1).max(300)).max(12).optional(),
});

export const clientQuestionSchema = z.object({
  id: identifier,
  question: z.string().trim().min(1).max(1000),
  relatedRequirementId: identifier,
  priority: prioritySchema,
  reason: z.string().trim().min(1).max(1000),
});

export const deliverableSchema = z.object({
  id: identifier,
  title: shortText,
  description: mediumText,
  status: z.enum(['confirmed', 'proposed']),
  priority: prioritySchema,
  sourceRequirementId: identifier.nullable().optional(),
  flags: z.array(z.string().trim().min(1).max(300)).max(12).optional(),
});

const stringList = z.array(z.string().trim().min(1).max(1000)).max(60);

export const briefSchema = z.object({
  objectives: stringList.default([]),
  targetUsers: stringList.default([]),
  confirmedScope: stringList.default([]),
  technicalRequirements: stringList.default([]),
  constraints: stringList.default([]),
  dependencies: stringList.default([]),
  risks: stringList.default([]),
  pendingDecisions: stringList.default([]),
  assumptions: stringList.default([]),
});

function addDuplicateIssues<T extends { id: string }>(
  items: T[],
  label: string,
  ctx: z.RefinementCtx,
): void {
  const seen = new Set<string>();
  for (const item of items) {
    if (seen.has(item.id)) {
      ctx.addIssue({
        code: 'custom',
        message: `Duplicate ${label} id: ${item.id}`,
        path: [label],
      });
    }
    seen.add(item.id);
  }
}

export const analysisSchema = z
  .object({
    projectTitle: z.string().trim().min(1).max(300),
    projectOverview: mediumText,
    requirements: z.array(requirementSchema).min(1).max(150),
    clientQuestions: z.array(clientQuestionSchema).max(150),
    deliverables: z.array(deliverableSchema).max(100),
    brief: briefSchema,
  })
  .superRefine((analysis, ctx) => {
    addDuplicateIssues(analysis.requirements, 'requirements', ctx);
    addDuplicateIssues(analysis.clientQuestions, 'clientQuestions', ctx);
    addDuplicateIssues(analysis.deliverables, 'deliverables', ctx);

    for (const [index, requirement] of analysis.requirements.entries()) {
      if (requirement.category === 'missing') {
        if (requirement.confidence !== null) {
          ctx.addIssue({
            code: 'custom',
            message: 'Missing requirements must not have a confidence value.',
            path: ['requirements', index, 'confidence'],
          });
        }
        if (requirement.evidence !== null) {
          ctx.addIssue({
            code: 'custom',
            message: 'Missing requirements must not contain evidence.',
            path: ['requirements', index, 'evidence'],
          });
        }
      } else if (requirement.confidence === null) {
        ctx.addIssue({
          code: 'custom',
          message: 'Confirmed and unclear requirements require a confidence value.',
          path: ['requirements', index, 'confidence'],
        });
      }
    }

    const requirementIds = new Set(analysis.requirements.map((requirement) => requirement.id));
    for (const [index, question] of analysis.clientQuestions.entries()) {
      if (!requirementIds.has(question.relatedRequirementId)) {
        ctx.addIssue({
          code: 'custom',
          message: `Question ${question.id} references an unknown requirement.`,
          path: ['clientQuestions', index, 'relatedRequirementId'],
        });
      }
    }

    const deliverableIds = new Set(analysis.deliverables.map((deliverable) => deliverable.id));
    if (deliverableIds.size !== analysis.deliverables.length) {
      ctx.addIssue({
        code: 'custom',
        message: 'Deliverable ids must be unique.',
        path: ['deliverables'],
      });
    }
  });

export const analyzeRequestSchema = z.object({
  input: z
    .string()
    .trim()
    .min(1, 'Please provide a project request to analyze.')
    .max(
      env.maxInputChars,
      `Request is too long. The maximum is ${env.maxInputChars.toLocaleString()} characters.`,
    ),
});

export const validateRequestSchema = z.object({
  input: z.string().trim().min(1).max(env.maxInputChars),
  analysis: analysisSchema,
});

export type Requirement = z.infer<typeof requirementSchema>;
export type ClientQuestion = z.infer<typeof clientQuestionSchema>;
export type Deliverable = z.infer<typeof deliverableSchema>;
export type Brief = z.infer<typeof briefSchema>;
export type Analysis = z.infer<typeof analysisSchema>;
export type Category = z.infer<typeof categorySchema>;
export type Confidence = z.infer<typeof confidenceSchema>;
export type Priority = z.infer<typeof prioritySchema>;
export type EvidenceStatus = z.infer<typeof evidenceStatusSchema>;

export const categoryLabels: Record<Category, string> = {
  confirmed: 'Confirmed',
  unclear: 'Unclear',
  missing: 'Missing',
};

export const priorityRank: Record<Priority, number> = {
  high: 0,
  medium: 1,
  low: 2,
};

export const confidenceRank: Record<Confidence, number> = {
  high: 0,
  medium: 1,
  low: 2,
};
