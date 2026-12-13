import type { Analysis, BriefDraft } from '../types/analysis.js';

export const NOT_SPECIFIED = 'Not specified — awaiting client confirmation.';

export type BriefListSectionKey =
  | 'objectives'
  | 'targetUsers'
  | 'confirmedScope'
  | 'confirmedRequirements'
  | 'requirementsToClarify'
  | 'missingInformation'
  | 'technicalRequirements'
  | 'constraints'
  | 'dependencies'
  | 'risks'
  | 'pendingDecisions'
  | 'assumptions'
  | 'unresolvedQuestions'
  | 'deliverables';

export type BriefSectionKey = BriefListSectionKey | 'projectTitle' | 'projectOverview';

export const BRIEF_SECTIONS: Array<{
  key: BriefListSectionKey;
  title: string;
  description: string;
}> = [
  {
    key: 'objectives',
    title: 'Project objectives',
    description: 'What the project should achieve. Keep these outcome-focused.',
  },
  {
    key: 'confirmedRequirements',
    title: 'Confirmed requirements',
    description: 'Requirements backed by exact evidence in the original request.',
  },
  {
    key: 'requirementsToClarify',
    title: 'Requirements to clarify',
    description:
      'Mentioned but vague, subjective, or conflicting. These are not agreed scope until the client answers.',
  },
  {
    key: 'missingInformation',
    title: 'Missing information',
    description:
      'Necessary details that are absent from the request. They are listed as gaps, never invented.',
  },
  {
    key: 'deliverables',
    title: 'Deliverables checklist',
    description: 'Confirmed deliverables are distinct from proposed work awaiting confirmation.',
  },
  {
    key: 'unresolvedQuestions',
    title: 'Client questions',
    description: 'Questions to send to the client before the brief is final.',
  },
  {
    key: 'risks',
    title: 'Risks',
    description: 'Known risks caused by unresolved or missing information.',
  },
  {
    key: 'constraints',
    title: 'Constraints',
    description: 'Confirmed budget, deadline, compliance, or delivery constraints.',
  },
  {
    key: 'targetUsers',
    title: 'Target users',
    description: 'Who the product is for. Only include users the client has confirmed.',
  },
  {
    key: 'confirmedScope',
    title: 'Confirmed scope',
    description:
      'The explicitly agreed scope. Do not move uncertain items here without client confirmation.',
  },
  {
    key: 'technicalRequirements',
    title: 'Technical requirements',
    description: 'Only technologies or technical constraints explicitly supported by the request.',
  },
  {
    key: 'dependencies',
    title: 'Dependencies',
    description: 'External systems, content, or decisions the project depends on.',
  },
  {
    key: 'pendingDecisions',
    title: 'Pending decisions',
    description: 'Items that cannot be finalised until the client responds.',
  },
  {
    key: 'assumptions',
    title: 'Assumptions',
    description:
      'Working assumptions — never confirmed facts. Add only assumptions you intend to validate.',
  },
];

function requirementContext(
  title: string,
  description: string,
  evidence: string | null,
  reason: string,
): string {
  const parts = [`${title} — ${description}`];
  if (evidence) parts.push(`Exact evidence: "${evidence}"`);
  if (reason) parts.push(`Why it matters: ${reason}`);
  return parts.join(' ');
}

/** Converts a generated analysis into an editable draft. Assumptions start empty on purpose. */
export function buildBriefDraft(analysis: Analysis): BriefDraft {
  const confirmed = analysis.requirements.filter(
    (requirement) =>
      requirement.category === 'confirmed' && requirement.evidenceStatus !== 'unverified',
  );
  const unclear = analysis.requirements.filter(
    (requirement) => requirement.category === 'unclear',
  );
  const missing = analysis.requirements.filter(
    (requirement) => requirement.category === 'missing',
  );

  return {
    projectTitle: analysis.projectTitle,
    projectOverview: analysis.projectOverview,
    objectives: [...analysis.brief.objectives],
    targetUsers: [...analysis.brief.targetUsers],
    confirmedScope: [...analysis.brief.confirmedScope],
    confirmedRequirements: confirmed.map((requirement) =>
      requirementContext(
        requirement.title,
        requirement.description,
        requirement.evidence,
        requirement.reason,
      ),
    ),
    requirementsToClarify: unclear.map((requirement) =>
      requirementContext(
        requirement.title,
        requirement.description,
        requirement.evidence,
        requirement.reason,
      ),
    ),
    missingInformation: missing.map((requirement) =>
      requirementContext(requirement.title, requirement.description, null, requirement.reason),
    ),
    technicalRequirements: [...analysis.brief.technicalRequirements],
    constraints: [...analysis.brief.constraints],
    dependencies: [...analysis.brief.dependencies],
    risks: [...analysis.brief.risks],
    pendingDecisions: [...analysis.brief.pendingDecisions],
    assumptions: [...analysis.brief.assumptions],
    unresolvedQuestions: analysis.clientQuestions.map((question) => question.question),
    deliverables: analysis.deliverables.map((deliverable) => ({
      ...deliverable,
      checked: false,
    })),
  };
}

/**
 * Merges a draft stored by an older version of BriefReady with newly generated
 * sections. User edits win; new fields are filled from the analysis.
 */
export function normalizeBriefDraft(
  draft: BriefDraft | undefined,
  analysis: Analysis,
): BriefDraft {
  const generated = buildBriefDraft(analysis);
  if (!draft) return generated;

  return {
    ...generated,
    ...draft,
    requirementsToClarify: draft.requirementsToClarify ?? generated.requirementsToClarify,
    missingInformation: draft.missingInformation ?? generated.missingInformation,
    deliverables:
      Array.isArray(draft.deliverables) && draft.deliverables.length > 0
        ? draft.deliverables
        : generated.deliverables,
  };
}

function listOrFallback(items: string[]): string {
  const values = items.filter((item) => item.trim() !== '');
  if (values.length === 0) return `_${NOT_SPECIFIED}_`;
  return values.map((item) => `- ${item}`).join('\n');
}

function deliverablesMarkdown(draft: BriefDraft): string {
  if (draft.deliverables.length === 0) return `_${NOT_SPECIFIED}_`;
  return draft.deliverables
    .map((deliverable) => {
      const checkbox = deliverable.checked ? '[x]' : '[ ]';
      const source =
        deliverable.status === 'confirmed'
          ? 'confirmed'
          : 'proposed — awaiting client confirmation';
      return `- ${checkbox} **${deliverable.title}** (${source}, ${deliverable.priority} priority) — ${deliverable.description}`;
    })
    .join('\n');
}

export function risksAndConstraintsMarkdown(draft: BriefDraft): string {
  const entries = [
    ...draft.constraints
      .filter((item) => item.trim() !== '')
      .map((item) => `- Constraint: ${item}`),
    ...draft.risks.filter((item) => item.trim() !== '').map((item) => `- Risk: ${item}`),
  ];
  if (entries.length === 0) return `_${NOT_SPECIFIED}_`;
  return entries.join('\n');
}

export function briefSectionMarkdown(section: BriefListSectionKey, draft: BriefDraft): string {
  if (section === 'deliverables') return deliverablesMarkdown(draft);
  return listOrFallback(draft[section]);
}

export function buildBriefMarkdown(draft: BriefDraft): string {
  const coreSections: Array<{ title: string; body: string }> = [
    { title: 'Project overview', body: draft.projectOverview || `_${NOT_SPECIFIED}_` },
    { title: 'Project objectives', body: listOrFallback(draft.objectives) },
    { title: 'Confirmed requirements', body: listOrFallback(draft.confirmedRequirements) },
    { title: 'Requirements to clarify', body: listOrFallback(draft.requirementsToClarify) },
    { title: 'Missing information', body: listOrFallback(draft.missingInformation) },
    { title: 'Deliverables checklist', body: deliverablesMarkdown(draft) },
    { title: 'Client questions', body: listOrFallback(draft.unresolvedQuestions) },
    { title: 'Risks and constraints', body: risksAndConstraintsMarkdown(draft) },
  ];

  const supportingSections: Array<{ title: string; body: string; items: string[] }> = [
    { title: 'Target users', body: listOrFallback(draft.targetUsers), items: draft.targetUsers },
    { title: 'Confirmed scope', body: listOrFallback(draft.confirmedScope), items: draft.confirmedScope },
    {
      title: 'Technical requirements',
      body: listOrFallback(draft.technicalRequirements),
      items: draft.technicalRequirements,
    },
    { title: 'Dependencies', body: listOrFallback(draft.dependencies), items: draft.dependencies },
    {
      title: 'Pending decisions',
      body: listOrFallback(draft.pendingDecisions),
      items: draft.pendingDecisions,
    },
  ];

  const parts = [
    `# ${draft.projectTitle || 'Project brief'}`,
    '',
    ...coreSections.flatMap((section) => [`## ${section.title}`, '', section.body, '']),
  ];

  for (const section of supportingSections) {
    if (section.items.some((item) => item.trim() !== '')) {
      parts.push(`## ${section.title}`, '', section.body, '');
    }
  }

  // Assumptions must always be explicit so an empty list is never mistaken for
  // an implicit agreement. The heading stays visible with an honest placeholder.
  parts.push('## Assumptions', '', listOrFallback(draft.assumptions), '');

  parts.push(
    '---',
    '_Prepared with BriefReady. Confirmed facts, interpretations, and pending decisions are kept separate. Items marked proposed or pending are not agreed scope._',
  );

  return parts.join('\n');
}

export function isSectionEdited(
  draft: BriefDraft,
  generated: BriefDraft,
  section: BriefSectionKey,
): boolean {
  return JSON.stringify(draft[section]) !== JSON.stringify(generated[section]);
}

export function briefToJson(draft: BriefDraft): string {
  return JSON.stringify(draft, null, 2);
}

export function updateList(items: string[], index: number, value: string): string[] {
  const next = [...items];
  next[index] = value;
  return next;
}

export function removeListItem(items: string[], index: number): string[] {
  return items.filter((_, itemIndex) => itemIndex !== index);
}

export function addListItem(items: string[], value = ''): string[] {
  return [...items, value];
}
