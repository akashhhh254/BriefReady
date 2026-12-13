import type { ReportDraft } from './report.js';

export type Category = 'confirmed' | 'unclear' | 'missing';
export type Confidence = 'high' | 'medium' | 'low';
export type Priority = 'high' | 'medium' | 'low';
export type EvidenceStatus = 'verified' | 'unverified' | 'missing' | 'not_applicable';

export interface SourcePosition {
  start: number;
  end: number;
}

export interface Requirement {
  id: string;
  title: string;
  description: string;
  category: Category;
  evidence: string | null;
  confidence: Confidence | null;
  priority: Priority;
  reason: string;
  evidenceStatus?: EvidenceStatus;
  sourcePosition?: SourcePosition | null;
  flags?: string[];
}

export interface ClientQuestion {
  id: string;
  question: string;
  relatedRequirementId: string;
  priority: Priority;
  reason: string;
}

export interface Deliverable {
  id: string;
  title: string;
  description: string;
  status: 'confirmed' | 'proposed';
  priority: Priority;
  sourceRequirementId?: string | null;
  flags?: string[];
}

export interface Brief {
  objectives: string[];
  targetUsers: string[];
  confirmedScope: string[];
  technicalRequirements: string[];
  constraints: string[];
  dependencies: string[];
  risks: string[];
  pendingDecisions: string[];
  assumptions: string[];
}

export interface Analysis {
  projectTitle: string;
  projectOverview: string;
  requirements: Requirement[];
  clientQuestions: ClientQuestion[];
  deliverables: Deliverable[];
  brief: Brief;
}

export interface ValidationSummary {
  counts: Record<Category, number>;
  evidence: {
    verified: number;
    rejected: number;
    notApplicable: number;
  };
  priorities: Record<Priority, number>;
  duplicateQuestionsRemoved: number;
  warnings: string[];
}

export interface AnalysisMeta {
  mode: 'rules' | 'ai';
  provider: string;
  model: string;
  generatedAt: string;
  durationMs: number;
  disclaimer: string;
}

export interface AnalyzeResponse {
  analysis: Analysis;
  validation: ValidationSummary;
  meta: AnalysisMeta;
}

export interface ValidateResponse {
  analysis: Analysis;
  validation: ValidationSummary;
}

export interface PublicConfig {
  appName: string;
  tagline: string;
  mode: 'rules' | 'ai';
  provider: string;
  model: string;
  aiConfigured: boolean;
  maxInputChars: number;
  disclosure: string;
  features: {
    evidenceValidation: boolean;
    editableBrief: boolean;
    persistentStorage: boolean;
  };
}

export interface DeliverableDraft extends Deliverable {
  checked: boolean;
}

export interface BriefDraft {
  projectTitle: string;
  projectOverview: string;
  objectives: string[];
  targetUsers: string[];
  confirmedScope: string[];
  confirmedRequirements: string[];
  requirementsToClarify: string[];
  missingInformation: string[];
  technicalRequirements: string[];
  constraints: string[];
  dependencies: string[];
  risks: string[];
  pendingDecisions: string[];
  assumptions: string[];
  unresolvedQuestions: string[];
  deliverables: DeliverableDraft[];
}

export interface AnalysisRecord {
  id: string;
  createdAt: string;
  input: string;
  analysis: Analysis;
  validation: ValidationSummary;
  meta: AnalysisMeta;
  briefDraft?: BriefDraft;
  reportDraft?: ReportDraft;
}

export type CategoryFilter = 'all' | Category;
export type RequirementSort = 'priority' | 'confidence' | 'original';
