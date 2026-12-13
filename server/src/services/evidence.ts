import type {
  Analysis,
  Category,
  ClientQuestion,
  Deliverable,
  Requirement,
} from '../validators/analysis.js';
import { priorityRank } from '../validators/analysis.js';

export interface EvidenceCheck {
  found: boolean;
  position: { start: number; end: number } | null;
}

export interface ValidationSummary {
  counts: Record<Category, number>;
  evidence: {
    verified: number;
    rejected: number;
    notApplicable: number;
  };
  priorities: {
    high: number;
    medium: number;
    low: number;
  };
  duplicateQuestionsRemoved: number;
  warnings: string[];
}

export function normalizeForComparison(value: string): string {
  return value.normalize('NFKC').toLowerCase().replace(/\s+/g, ' ').trim();
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function stripWrappingQuotes(value: string): string {
  const trimmed = value.trim();
  const pairs: Array<[string, string]> = [
    ['"', '"'],
    ["'", "'"],
    ['“', '”'],
    ['‘', '’'],
  ];
  for (const [open, close] of pairs) {
    if (trimmed.startsWith(open) && trimmed.endsWith(close) && trimmed.length > 2) {
      return trimmed.slice(open.length, -close.length).trim();
    }
  }
  return trimmed;
}

/**
 * Confirms that a quotation genuinely exists in the source text.
 * Only case and whitespace are normalized; wording and punctuation are preserved.
 */
export function findEvidenceInSource(source: string, rawEvidence: string): EvidenceCheck {
  const evidence = stripWrappingQuotes(rawEvidence);
  if (!evidence) return { found: false, position: null };

  const normalizedSource = normalizeForComparison(source);
  const normalizedEvidence = normalizeForComparison(evidence);
  if (!normalizedEvidence || !normalizedSource.includes(normalizedEvidence)) {
    return { found: false, position: null };
  }

  const exactIndex = source.toLowerCase().indexOf(evidence.toLowerCase());
  if (exactIndex >= 0) {
    return {
      found: true,
      position: { start: exactIndex, end: exactIndex + evidence.length },
    };
  }

  const flexiblePattern = evidence
    .split(/\s+/)
    .filter(Boolean)
    .map(escapeRegExp)
    .join('\\s+');
  const match = new RegExp(flexiblePattern, 'i').exec(source);
  if (match?.index !== undefined) {
    return {
      found: true,
      position: { start: match.index, end: match.index + match[0].length },
    };
  }

  return { found: true, position: null };
}

function pushFlag(item: { flags?: string[] }, flag: string): void {
  const flags = item.flags ?? [];
  if (!flags.includes(flag)) item.flags = [...flags, flag];
}

function normalizeRequirementEvidence(
  requirement: Requirement,
  source: string,
  warnings: string[],
): Requirement {
  const next: Requirement = { ...requirement, flags: [...(requirement.flags ?? [])] };

  if (next.category === 'missing') {
    next.evidence = null;
    next.confidence = null;
    next.evidenceStatus = 'not_applicable';
    next.sourcePosition = null;
    pushFlag(next, 'not-stated');
    return next;
  }

  if (!next.evidence || next.evidence.trim() === '') {
    if (next.category === 'confirmed') {
      next.category = 'unclear';
      next.confidence = 'low';
      next.evidenceStatus = 'missing';
      next.sourcePosition = null;
      pushFlag(next, 'evidence-missing');
      next.reason = `${next.reason} Evidence was not supplied, so this cannot remain confirmed. It was reclassified as unclear for client verification.`;
      warnings.push(
        `"${next.title}" was reclassified from confirmed to unclear because no evidence was supplied.`,
      );
    } else {
      next.evidenceStatus = 'not_applicable';
      next.sourcePosition = null;
    }
    return next;
  }

  const check = findEvidenceInSource(source, next.evidence);
  if (check.found) {
    next.evidenceStatus = 'verified';
    next.sourcePosition = check.position;
    return next;
  }

  if (next.category === 'confirmed') {
    next.category = 'unclear';
    next.confidence = 'low';
    next.reason = `${next.reason} The supplied quotation could not be found in the original request, so the item was reclassified as unclear and the unsupported quotation was removed.`;
    warnings.push(
      `Rejected invented evidence for "${next.title}". The item was reclassified from confirmed to unclear.`,
    );
  } else {
    next.reason = `${next.reason} The supplied quotation could not be found in the original request and was removed.`;
    warnings.push(`Removed unsupported evidence for unclear requirement "${next.title}".`);
  }

  next.evidence = null;
  next.evidenceStatus = 'unverified';
  next.sourcePosition = null;
  pushFlag(next, 'evidence-rejected');
  return next;
}

function dedupeRequirements(requirements: Requirement[]): Requirement[] {
  const seen = new Set<string>();
  const result: Requirement[] = [];
  for (const requirement of requirements) {
    const key = `${requirement.category}:${normalizeForComparison(requirement.title)}`;
    if (seen.has(key)) continue;
    seen.add(key);
    result.push(requirement);
  }
  return result;
}

function questionKey(question: ClientQuestion): string {
  return normalizeForComparison(question.question).replace(/[^a-z0-9 ]/g, '');
}

function dedupeQuestions(
  questions: ClientQuestion[],
  validRequirementIds: Set<string>,
): { questions: ClientQuestion[]; removed: number } {
  const byKey = new Map<string, ClientQuestion>();
  let removed = 0;

  for (const question of questions) {
    if (!validRequirementIds.has(question.relatedRequirementId)) {
      removed += 1;
      continue;
    }
    const key = questionKey(question);
    const existing = byKey.get(key);
    if (!existing) {
      byKey.set(key, question);
      continue;
    }
    removed += 1;
    if (priorityRank[question.priority] < priorityRank[existing.priority]) {
      byKey.set(key, question);
    }
  }

  const sorted = [...byKey.values()].sort((a, b) => priorityRank[a.priority] - priorityRank[b.priority]);
  return { questions: sorted, removed };
}

function validateDeliverables(
  deliverables: Deliverable[],
  requirements: Requirement[],
  warnings: string[],
): Deliverable[] {
  const requirementMap = new Map(requirements.map((requirement) => [requirement.id, requirement]));

  const next = deliverables.map((deliverable) => {
    const copy: Deliverable = { ...deliverable, flags: [...(deliverable.flags ?? [])] };
    if (copy.status !== 'confirmed') return copy;

    const source = copy.sourceRequirementId
      ? requirementMap.get(copy.sourceRequirementId)
      : undefined;

    if (!source || source.category !== 'confirmed' || source.evidenceStatus !== 'verified') {
      copy.status = 'proposed';
      pushFlag(copy, 'awaiting-confirmation');
      warnings.push(
        `Deliverable "${copy.title}" was downgraded to proposed because it is not backed by a verified confirmed requirement.`,
      );
    }
    return copy;
  });

  return next.sort((a, b) => {
    if (a.status !== b.status) return a.status === 'confirmed' ? -1 : 1;
    return priorityRank[a.priority] - priorityRank[b.priority];
  });
}

function cleanStringList(items: string[]): string[] {
  const seen = new Set<string>();
  const result: string[] = [];
  for (const item of items) {
    const trimmed = item.trim();
    if (!trimmed) continue;
    const key = normalizeForComparison(trimmed);
    if (seen.has(key)) continue;
    seen.add(key);
    result.push(trimmed);
  }
  return result;
}

export interface ValidationResult {
  analysis: Analysis;
  summary: ValidationSummary;
}

/**
 * Full post-AI validation pipeline:
 *  - never allows unverified evidence to remain attached to a confirmed item
 *  - removes invented quotations
 *  - downgrades unsupported confirmed deliverables
 *  - deduplicates and orders questions by impact
 */
export function validateAnalysis(input: string, rawAnalysis: Analysis): ValidationResult {
  const warnings: string[] = [];
  const analysis: Analysis = structuredClone(rawAnalysis);

  analysis.requirements = dedupeRequirements(
    analysis.requirements.map((requirement) =>
      normalizeRequirementEvidence(requirement, input, warnings),
    ),
  );

  const requirementIds = new Set(analysis.requirements.map((requirement) => requirement.id));
  const questionResult = dedupeQuestions(analysis.clientQuestions, requirementIds);
  analysis.clientQuestions = questionResult.questions;
  if (questionResult.removed > 0) {
    warnings.push(`${questionResult.removed} duplicate or orphaned client question(s) were removed.`);
  }

  analysis.deliverables = validateDeliverables(analysis.deliverables, analysis.requirements, warnings);

  analysis.brief = {
    objectives: cleanStringList(analysis.brief.objectives),
    targetUsers: cleanStringList(analysis.brief.targetUsers),
    confirmedScope: cleanStringList(analysis.brief.confirmedScope),
    technicalRequirements: cleanStringList(analysis.brief.technicalRequirements),
    constraints: cleanStringList(analysis.brief.constraints),
    dependencies: cleanStringList(analysis.brief.dependencies),
    risks: cleanStringList(analysis.brief.risks),
    pendingDecisions: cleanStringList(analysis.brief.pendingDecisions),
    assumptions: cleanStringList(analysis.brief.assumptions),
  };

  const counts: Record<Category, number> = { confirmed: 0, unclear: 0, missing: 0 };
  const priorities: Record<'high' | 'medium' | 'low', number> = { high: 0, medium: 0, low: 0 };
  const evidence = { verified: 0, rejected: 0, notApplicable: 0 };

  for (const requirement of analysis.requirements) {
    counts[requirement.category] += 1;
    priorities[requirement.priority] += 1;
    if (requirement.evidenceStatus === 'verified') evidence.verified += 1;
    else if (requirement.evidenceStatus === 'unverified' || requirement.evidenceStatus === 'missing') {
      evidence.rejected += 1;
    } else {
      evidence.notApplicable += 1;
    }

    if (requirement.category === 'confirmed' && requirement.evidenceStatus !== 'verified') {
      warnings.push(
        `Confirmed requirement "${requirement.title}" does not have verified evidence and should be reviewed.`,
      );
    }
  }

  const uniqueWarnings = [...new Set(warnings)];

  return {
    analysis,
    summary: {
      counts,
      evidence,
      priorities,
      duplicateQuestionsRemoved: questionResult.removed,
      warnings: uniqueWarnings,
    },
  };
}
