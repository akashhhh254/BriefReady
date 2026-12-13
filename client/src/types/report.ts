import type { Priority } from './analysis.js';

/* -------------------------------------------------------------------------- */
/* Editable report draft                                                       */
/* -------------------------------------------------------------------------- */

export interface ReportRequirement {
  id: string;
  title: string;
  detail: string;
  priority: Priority;
  /** Verbatim client evidence. Empty for missing requirements. */
  evidence: string;
  /** Why this item matters or why it cannot be treated as scope yet. */
  reason: string;
  source: 'confirmed' | 'missing' | 'clarify';
}

export interface ReportQuestion {
  id: string;
  question: string;
  priority: Priority;
  reason: string;
}

export interface ReportItem {
  id: string;
  title: string;
  detail: string;
  priority?: Priority;
  status?: 'confirmed' | 'proposed';
}

export interface ReportMilestone {
  id: string;
  phase: string;
  focus: string;
  duration: string;
}

/**
 * Every editable field of the client-ready report. It is stored alongside the
 * analysis in sessionStorage; exports always render the current draft, so
 * editing never requires regenerating the analysis.
 */
export interface ReportDraft {
  projectTitle: string;
  preparedFor: string;
  version: string;
  projectOverview: string;
  objectives: string[];
  executiveSummary: string;
  problemStatement: string;
  confirmedRequirements: ReportRequirement[];
  missingRequirements: ReportRequirement[];
  clarifyRequirements: ReportRequirement[];
  functionalRequirements: ReportItem[];
  nonFunctionalRequirements: ReportItem[];
  userRoles: ReportItem[];
  architecture: ReportItem[];
  technicalConstraints: string[];
  coreModules: ReportItem[];
  userWorkflow: string[];
  databaseRequirements: ReportItem[];
  securityRequirements: ReportItem[];
  risks: ReportItem[];
  clientQuestions: ReportQuestion[];
  scopeIn: string[];
  scopeOut: string[];
  assumptions: string[];
  acceptanceCriteria: string[];
  milestones: ReportMilestone[];
  timeline: string;
  budget: string;
  estimateNotes: string[];
  finalBrief: string;
}

/* -------------------------------------------------------------------------- */
/* Renderable document model                                                   */
/* -------------------------------------------------------------------------- */

export type ReportBlock =
  | { kind: 'paragraph'; text: string }
  | { kind: 'bullets'; items: string[]; ordered?: boolean; start?: number }
  | {
      kind: 'table';
      columns: string[];
      rows: string[][];
      widths?: number[];
      caption?: string;
      continued?: boolean;
      compact?: boolean;
    }
  | { kind: 'callout'; tone: 'info' | 'warning' | 'success'; title?: string; text: string }
  | { kind: 'kv'; rows: Array<{ label: string; value: string }> }
  | { kind: 'subheading'; text: string }
  | { kind: 'section-heading'; id: string; number: number; title: string };

export interface ReportSection {
  id: string;
  number: number;
  title: string;
  blocks: ReportBlock[];
}

export interface ReportDocument {
  title: string;
  subtitle: string;
  preparedFor: string;
  preparedBy: string;
  date: string;
  version: string;
  modeLabel: string;
  disclaimer: string;
  footerNote: string;
  sections: ReportSection[];
}

export type ReportOrientation = 'portrait' | 'landscape';

export interface ReportMetric {
  value: string;
  label: string;
  tone?: 'default' | 'success' | 'warning' | 'danger';
}

export const REPORT_SECTION_TITLES = [
  'Executive Summary',
  'Project Overview',
  'Problem Statement',
  'Confirmed Requirements',
  'Missing Requirements',
  'Functional Requirements',
  'Non-Functional Requirements',
  'User Roles and Permissions',
  'Proposed Technical Architecture',
  'Core Features and Modules',
  'User Workflow',
  'Database Requirements',
  'Security Requirements',
  'Risks and Challenges',
  'Client Clarification Questions',
  'Project Scope',
  'Acceptance Criteria',
  'Development Milestones',
  'Estimated Budget and Timeline',
  'Final Project Brief',
] as const;

export const REPORT_SECTION_IDS = [
  'executive-summary',
  'project-overview',
  'problem-statement',
  'confirmed-requirements',
  'missing-requirements',
  'functional-requirements',
  'non-functional-requirements',
  'user-roles',
  'architecture',
  'core-modules',
  'user-workflow',
  'database-requirements',
  'security-requirements',
  'risks',
  'client-questions',
  'project-scope',
  'acceptance-criteria',
  'milestones',
  'budget-timeline',
  'final-brief',
] as const;

export type ReportSectionId = (typeof REPORT_SECTION_IDS)[number];
