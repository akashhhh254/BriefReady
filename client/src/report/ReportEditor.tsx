import { Plus, Trash2 } from 'lucide-react';
import type { ReactElement, ReactNode } from 'react';
import type { Priority } from '../types/analysis.js';
import type {
  ReportDraft,
  ReportItem,
  ReportMilestone,
  ReportQuestion,
  ReportRequirement,
} from '../types/report.js';

type StringKeys =
  | 'objectives'
  | 'technicalConstraints'
  | 'userWorkflow'
  | 'scopeIn'
  | 'scopeOut'
  | 'assumptions'
  | 'acceptanceCriteria'
  | 'estimateNotes';

type TextKeys =
  | 'projectTitle'
  | 'preparedFor'
  | 'version'
  | 'projectOverview'
  | 'executiveSummary'
  | 'problemStatement'
  | 'timeline'
  | 'budget'
  | 'finalBrief';

const PRIORITIES: Priority[] = ['high', 'medium', 'low'];

function makeId(prefix: string): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}-${crypto.randomUUID()}`;
  }
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function Group({
  title,
  description,
  children,
  open = false,
}: {
  title: string;
  description?: string;
  children: ReactNode;
  open?: boolean;
}): ReactElement {
  return (
    <details className="group rounded-xl border border-line bg-surface" open={open}>
      <summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-4 py-3.5 [&::-webkit-details-marker]:hidden">
        <div className="min-w-0">
          <h3 className="text-[13px] font-semibold text-ink">{title}</h3>
          {description ? <p className="mt-0.5 text-[11px] leading-5 text-muted">{description}</p> : null}
        </div>
        <span className="text-[11px] font-medium text-muted group-open:hidden">Edit</span>
        <span className="hidden text-[11px] font-medium text-muted group-open:inline">Close</span>
      </summary>
      <div className="space-y-3 border-t border-line px-4 py-4">{children}</div>
    </details>
  );
}

function TextField({
  label,
  value,
  onChange,
  multiline = false,
  rows = 3,
  hint,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  multiline?: boolean;
  rows?: number;
  hint?: string;
}): ReactElement {
  return (
    <label className="block">
      <span className="label !mb-1 !text-[11px]">{label}</span>
      {multiline ? (
        <textarea
          className="textarea !py-2 !text-[12px] !leading-5"
          rows={rows}
          value={value}
          onChange={(event) => onChange(event.target.value)}
        />
      ) : (
        <input
          className="input !py-2 !text-[12px]"
          value={value}
          onChange={(event) => onChange(event.target.value)}
        />
      )}
      {hint ? <span className="mt-1 block text-[10px] leading-4 text-faint">{hint}</span> : null}
    </label>
  );
}

function RemoveButton({ label, onClick }: { label: string; onClick: () => void }): ReactElement {
  return (
    <button
      type="button"
      className="flex h-7 w-7 shrink-0 items-center justify-center rounded text-faint transition-colors hover:bg-danger-soft hover:text-danger"
      onClick={onClick}
      aria-label={label}
    >
      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
    </button>
  );
}

function AddButton({ label, onClick }: { label: string; onClick: () => void }): ReactElement {
  return (
    <button type="button" className="btn-ghost btn-sm" onClick={onClick}>
      <Plus className="h-3.5 w-3.5" aria-hidden="true" />
      {label}
    </button>
  );
}

function StringListEditor({
  label,
  values,
  onChange,
  rows = 2,
  addLabel,
  hint,
}: {
  label: string;
  values: string[];
  onChange: (values: string[]) => void;
  rows?: number;
  addLabel: string;
  hint?: string;
}): ReactElement {
  return (
    <div>
      <p className="label !mb-1 !text-[11px]">{label}</p>
      <div className="space-y-2">
        {values.map((value, index) => (
          <div className="flex items-start gap-2" key={index}>
            <textarea
              className="textarea !py-2 !text-[12px] !leading-5"
              rows={rows}
              value={value}
              onChange={(event) =>
                onChange(values.map((item, itemIndex) => (itemIndex === index ? event.target.value : item)))
              }
              aria-label={`${label} item ${index + 1}`}
            />
            <RemoveButton
              label={`Remove ${label} item ${index + 1}`}
              onClick={() => onChange(values.filter((_, itemIndex) => itemIndex !== index))}
            />
          </div>
        ))}
      </div>
      <div className="mt-2">
        <AddButton label={addLabel} onClick={() => onChange([...values, ''])} />
      </div>
      {hint ? <p className="mt-1 text-[10px] leading-4 text-faint">{hint}</p> : null}
    </div>
  );
}

function StatusSelect({
  value,
  onChange,
}: {
  value: ReportItem['status'];
  onChange: (value: ReportItem['status']) => void;
}): ReactElement {
  return (
    <select
      className="input !w-auto !py-1.5 !text-[11px]"
      value={value ?? 'proposed'}
      onChange={(event) => onChange(event.target.value as ReportItem['status'])}
      aria-label="Status"
    >
      <option value="confirmed">Confirmed</option>
      <option value="proposed">Proposed</option>
    </select>
  );
}

function PrioritySelect({
  value,
  onChange,
}: {
  value: Priority;
  onChange: (value: Priority) => void;
}): ReactElement {
  return (
    <select
      className="input !w-auto !py-1.5 !text-[11px]"
      value={value}
      onChange={(event) => onChange(event.target.value as Priority)}
      aria-label="Priority"
    >
      {PRIORITIES.map((priority) => (
        <option key={priority} value={priority}>
          {priority[0]!.toUpperCase() + priority.slice(1)}
        </option>
      ))}
    </select>
  );
}

function ItemsEditor({
  label,
  items,
  onChange,
  addLabel,
  showPriority = false,
  showStatus = true,
  statusLockedToProposed = false,
}: {
  label: string;
  items: ReportItem[];
  onChange: (items: ReportItem[]) => void;
  addLabel: string;
  showPriority?: boolean;
  showStatus?: boolean;
  statusLockedToProposed?: boolean;
}): ReactElement {
  const update = (index: number, patch: Partial<ReportItem>): void => {
    onChange(items.map((item, itemIndex) => (itemIndex === index ? { ...item, ...patch } : item)));
  };

  return (
    <div>
      <p className="label !mb-1 !text-[11px]">{label}</p>
      <div className="space-y-2.5">
        {items.map((item, index) => (
          <div className="rounded-lg border border-line bg-surface-2/40 p-2.5" key={item.id}>
            <div className="flex items-start gap-2">
              <div className="min-w-0 flex-1 space-y-2">
                <input
                  className="input !py-1.5 !text-[12px] !font-medium"
                  value={item.title}
                  onChange={(event) => update(index, { title: event.target.value })}
                  aria-label={`${label} ${index + 1} title`}
                  placeholder="Title"
                />
                <textarea
                  className="textarea !py-1.5 !text-[11px] !leading-5"
                  rows={2}
                  value={item.detail}
                  onChange={(event) => update(index, { detail: event.target.value })}
                  aria-label={`${label} ${index + 1} detail`}
                  placeholder="Description"
                />
                <div className="flex flex-wrap items-center gap-2">
                  {showStatus ? (
                    <StatusSelect
                      value={statusLockedToProposed ? 'proposed' : item.status}
                      onChange={(status) => {
                        if (!statusLockedToProposed) update(index, { status });
                      }}
                    />
                  ) : null}
                  {showPriority ? (
                    <PrioritySelect
                      value={item.priority ?? 'medium'}
                      onChange={(priority) => update(index, { priority })}
                    />
                  ) : null}
                </div>
              </div>
              <RemoveButton
                label={`Remove ${label} ${index + 1}`}
                onClick={() => onChange(items.filter((_, itemIndex) => itemIndex !== index))}
              />
            </div>
          </div>
        ))}
      </div>
      <div className="mt-2">
        <AddButton
          label={addLabel}
          onClick={() =>
            onChange([
              ...items,
              {
                id: makeId('item'),
                title: '',
                detail: '',
                status: 'proposed',
                priority: 'medium',
              },
            ])
          }
        />
      </div>
    </div>
  );
}

function RequirementsEditor({
  label,
  requirements,
  onChange,
  includeEvidence,
}: {
  label: string;
  requirements: ReportRequirement[];
  onChange: (requirements: ReportRequirement[]) => void;
  includeEvidence: boolean;
}): ReactElement {
  const update = (index: number, patch: Partial<ReportRequirement>): void => {
    onChange(
      requirements.map((requirement, itemIndex) =>
        itemIndex === index ? { ...requirement, ...patch } : requirement,
      ),
    );
  };

  return (
    <div>
      <p className="label !mb-1 !text-[11px]">{label}</p>
      <div className="space-y-2.5">
        {requirements.map((requirement, index) => (
          <div className="rounded-lg border border-line bg-surface-2/40 p-2.5" key={requirement.id}>
            <div className="flex items-start gap-2">
              <div className="min-w-0 flex-1 space-y-2">
                <input
                  className="input !py-1.5 !text-[12px] !font-medium"
                  value={requirement.title}
                  onChange={(event) => update(index, { title: event.target.value })}
                  aria-label={`${label} ${index + 1} title`}
                  placeholder="Requirement"
                />
                <textarea
                  className="textarea !py-1.5 !text-[11px] !leading-5"
                  rows={2}
                  value={requirement.detail}
                  onChange={(event) => update(index, { detail: event.target.value })}
                  aria-label={`${label} ${index + 1} description`}
                  placeholder="Description"
                />
                <textarea
                  className="textarea !py-1.5 !text-[11px] !leading-5"
                  rows={2}
                  value={requirement.reason}
                  onChange={(event) => update(index, { reason: event.target.value })}
                  aria-label={`${label} ${index + 1} reason`}
                  placeholder="Why it matters"
                />
                {includeEvidence ? (
                  <textarea
                    className="textarea !py-1.5 !text-[11px] !leading-5"
                    rows={2}
                    value={requirement.evidence}
                    onChange={(event) => update(index, { evidence: event.target.value })}
                    aria-label={`${label} ${index + 1} verbatim evidence`}
                    placeholder="Verbatim client evidence (leave empty if none)"
                  />
                ) : null}
                <PrioritySelect
                  value={requirement.priority}
                  onChange={(priority) => update(index, { priority })}
                />
              </div>
              <RemoveButton
                label={`Remove ${label} ${index + 1}`}
                onClick={() => onChange(requirements.filter((_, itemIndex) => itemIndex !== index))}
              />
            </div>
          </div>
        ))}
      </div>
      <div className="mt-2">
        <AddButton
          label={`Add ${label.toLowerCase()}`}
          onClick={() =>
            onChange([
              ...requirements,
              {
                id: makeId('requirement'),
                title: '',
                detail: '',
                priority: 'medium',
                evidence: '',
                reason: '',
                source: includeEvidence ? 'confirmed' : 'missing',
              },
            ])
          }
        />
      </div>
    </div>
  );
}

function QuestionsEditor({
  questions,
  onChange,
}: {
  questions: ReportQuestion[];
  onChange: (questions: ReportQuestion[]) => void;
}): ReactElement {
  const update = (index: number, patch: Partial<ReportQuestion>): void => {
    onChange(
      questions.map((question, itemIndex) =>
        itemIndex === index ? { ...question, ...patch } : question,
      ),
    );
  };

  return (
    <div>
      <p className="label !mb-1 !text-[11px]">Client clarification questions</p>
      <div className="space-y-2.5">
        {questions.map((question, index) => (
          <div className="rounded-lg border border-line bg-surface-2/40 p-2.5" key={question.id}>
            <div className="flex items-start gap-2">
              <div className="min-w-0 flex-1 space-y-2">
                <textarea
                  className="textarea !py-1.5 !text-[12px] !leading-5"
                  rows={2}
                  value={question.question}
                  onChange={(event) => update(index, { question: event.target.value })}
                  aria-label={`Question ${index + 1}`}
                  placeholder="Question for the client"
                />
                <textarea
                  className="textarea !py-1.5 !text-[11px] !leading-5"
                  rows={2}
                  value={question.reason}
                  onChange={(event) => update(index, { reason: event.target.value })}
                  aria-label={`Question ${index + 1} reason`}
                  placeholder="Why it matters"
                />
                <PrioritySelect
                  value={question.priority}
                  onChange={(priority) => update(index, { priority })}
                />
              </div>
              <RemoveButton
                label={`Remove question ${index + 1}`}
                onClick={() => onChange(questions.filter((_, itemIndex) => itemIndex !== index))}
              />
            </div>
          </div>
        ))}
      </div>
      <div className="mt-2">
        <AddButton
          label="Add question"
          onClick={() =>
            onChange([
              ...questions,
              { id: makeId('question'), question: '', reason: '', priority: 'medium' },
            ])
          }
        />
      </div>
    </div>
  );
}

function MilestonesEditor({
  milestones,
  onChange,
}: {
  milestones: ReportMilestone[];
  onChange: (milestones: ReportMilestone[]) => void;
}): ReactElement {
  const update = (index: number, patch: Partial<ReportMilestone>): void => {
    onChange(
      milestones.map((milestone, itemIndex) =>
        itemIndex === index ? { ...milestone, ...patch } : milestone,
      ),
    );
  };
  return (
    <div>
      <p className="label !mb-1 !text-[11px]">Development milestones</p>
      <div className="space-y-2.5">
        {milestones.map((milestone, index) => (
          <div className="rounded-lg border border-line bg-surface-2/40 p-2.5" key={milestone.id}>
            <div className="flex items-start gap-2">
              <div className="min-w-0 flex-1 space-y-2">
                <div className="grid gap-2 sm:grid-cols-[1.4fr_0.6fr]">
                  <input
                    className="input !py-1.5 !text-[12px] !font-medium"
                    value={milestone.phase}
                    onChange={(event) => update(index, { phase: event.target.value })}
                    aria-label={`Milestone ${index + 1} phase`}
                    placeholder="Phase"
                  />
                  <input
                    className="input !py-1.5 !text-[12px]"
                    value={milestone.duration}
                    onChange={(event) => update(index, { duration: event.target.value })}
                    aria-label={`Milestone ${index + 1} duration`}
                    placeholder="Duration"
                  />
                </div>
                <textarea
                  className="textarea !py-1.5 !text-[11px] !leading-5"
                  rows={2}
                  value={milestone.focus}
                  onChange={(event) => update(index, { focus: event.target.value })}
                  aria-label={`Milestone ${index + 1} focus`}
                  placeholder="Focus"
                />
              </div>
              <RemoveButton
                label={`Remove milestone ${index + 1}`}
                onClick={() => onChange(milestones.filter((_, itemIndex) => itemIndex !== index))}
              />
            </div>
          </div>
        ))}
      </div>
      <div className="mt-2">
        <AddButton
          label="Add milestone"
          onClick={() =>
            onChange([
              ...milestones,
              { id: makeId('milestone'), phase: '', focus: '', duration: '' },
            ])
          }
        />
      </div>
    </div>
  );
}

export function ReportEditor({
  draft,
  onChange,
}: {
  draft: ReportDraft;
  onChange: (draft: ReportDraft) => void;
}): ReactElement {
  const setText = (key: TextKeys, value: string): void => {
    onChange({ ...draft, [key]: value });
  };
  const setList = (key: StringKeys, value: string[]): void => {
    onChange({ ...draft, [key]: value });
  };

  return (
    <div className="space-y-2.5">
      <p className="rounded-lg border border-line bg-surface-2 px-3 py-2.5 text-[11px] leading-5 text-muted">
        Every change is saved in this browser tab and reflected in the preview immediately. Exports
        always use the current edits.
      </p>

      <Group title="Document details" description="Cover title, client, version and core narrative." open>
        <div className="grid gap-3 sm:grid-cols-2">
          <TextField
            label="Project title"
            value={draft.projectTitle}
            onChange={(value) => setText('projectTitle', value)}
          />
          <TextField
            label="Prepared for"
            value={draft.preparedFor}
            onChange={(value) => setText('preparedFor', value)}
          />
          <TextField
            label="Report version"
            value={draft.version}
            onChange={(value) => setText('version', value)}
          />
        </div>
        <TextField
          label="Executive summary"
          value={draft.executiveSummary}
          onChange={(value) => setText('executiveSummary', value)}
          multiline
          rows={5}
        />
        <TextField
          label="Project overview"
          value={draft.projectOverview}
          onChange={(value) => setText('projectOverview', value)}
          multiline
          rows={4}
        />
        <TextField
          label="Problem statement"
          value={draft.problemStatement}
          onChange={(value) => setText('problemStatement', value)}
          multiline
          rows={4}
        />
      </Group>

      <Group title="Requirements" description="Confirmed, missing, and ambiguous items with priority.">
        <RequirementsEditor
          label="Confirmed requirements"
          requirements={draft.confirmedRequirements}
          onChange={(value) => onChange({ ...draft, confirmedRequirements: value })}
          includeEvidence
        />
        <RequirementsEditor
          label="Missing requirements"
          requirements={draft.missingRequirements}
          onChange={(value) => onChange({ ...draft, missingRequirements: value })}
          includeEvidence={false}
        />
        <RequirementsEditor
          label="Needs clarification"
          requirements={draft.clarifyRequirements}
          onChange={(value) => onChange({ ...draft, clarifyRequirements: value })}
          includeEvidence
        />
      </Group>

      <Group title="Functional & non-functional requirements">
        <ItemsEditor
          label="Functional requirements"
          items={draft.functionalRequirements}
          onChange={(value) => onChange({ ...draft, functionalRequirements: value })}
          addLabel="Add functional requirement"
          showPriority
        />
        <ItemsEditor
          label="Non-functional requirements"
          items={draft.nonFunctionalRequirements}
          onChange={(value) => onChange({ ...draft, nonFunctionalRequirements: value })}
          addLabel="Add non-functional requirement"
          statusLockedToProposed
        />
      </Group>

      <Group title="Technical recommendations" description="Architecture, modules, roles, data, and workflow.">
        <ItemsEditor
          label="User roles and permissions"
          items={draft.userRoles}
          onChange={(value) => onChange({ ...draft, userRoles: value })}
          addLabel="Add role"
          statusLockedToProposed
        />
        <ItemsEditor
          label="Proposed technical architecture"
          items={draft.architecture}
          onChange={(value) => onChange({ ...draft, architecture: value })}
          addLabel="Add architecture component"
          statusLockedToProposed
        />
        <StringListEditor
          label="Technical constraints and dependencies"
          values={draft.technicalConstraints}
          onChange={(value) => setList('technicalConstraints', value)}
          addLabel="Add constraint"
        />
        <ItemsEditor
          label="Core features and modules"
          items={draft.coreModules}
          onChange={(value) => onChange({ ...draft, coreModules: value })}
          addLabel="Add module"
        />
        <StringListEditor
          label="User workflow (ordered)"
          values={draft.userWorkflow}
          onChange={(value) => setList('userWorkflow', value)}
          addLabel="Add workflow step"
          rows={2}
        />
        <ItemsEditor
          label="Database requirements"
          items={draft.databaseRequirements}
          onChange={(value) => onChange({ ...draft, databaseRequirements: value })}
          addLabel="Add entity"
          statusLockedToProposed
        />
        <ItemsEditor
          label="Security requirements"
          items={draft.securityRequirements}
          onChange={(value) => onChange({ ...draft, securityRequirements: value })}
          addLabel="Add security control"
          statusLockedToProposed
        />
      </Group>

      <Group title="Risks & client questions">
        <ItemsEditor
          label="Risks and challenges"
          items={draft.risks}
          onChange={(value) => onChange({ ...draft, risks: value })}
          addLabel="Add risk"
          showPriority
          showStatus={false}
        />
        <QuestionsEditor
          questions={draft.clientQuestions}
          onChange={(value) => onChange({ ...draft, clientQuestions: value })}
        />
      </Group>

      <Group title="Scope & acceptance">
        <StringListEditor
          label="In scope (confirmed)"
          values={draft.scopeIn}
          onChange={(value) => setList('scopeIn', value)}
          addLabel="Add scope item"
        />
        <StringListEditor
          label="Out of scope unless separately agreed"
          values={draft.scopeOut}
          onChange={(value) => setList('scopeOut', value)}
          addLabel="Add exclusion"
        />
        <StringListEditor
          label="Assumptions"
          values={draft.assumptions}
          onChange={(value) => setList('assumptions', value)}
          addLabel="Add assumption"
        />
        <StringListEditor
          label="Acceptance criteria (ordered)"
          values={draft.acceptanceCriteria}
          onChange={(value) => setList('acceptanceCriteria', value)}
          addLabel="Add acceptance criterion"
        />
        <StringListEditor
          label="Objectives"
          values={draft.objectives}
          onChange={(value) => setList('objectives', value)}
          addLabel="Add objective"
        />
      </Group>

      <Group title="Timeline, budget & final brief">
        <div className="grid gap-3 sm:grid-cols-2">
          <TextField
            label="Indicative timeline"
            value={draft.timeline}
            onChange={(value) => setText('timeline', value)}
          />
          <TextField
            label="Indicative budget"
            value={draft.budget}
            onChange={(value) => setText('budget', value)}
          />
        </div>
        <MilestonesEditor
          milestones={draft.milestones}
          onChange={(value) => onChange({ ...draft, milestones: value })}
        />
        <StringListEditor
          label="Basis of estimate"
          values={draft.estimateNotes}
          onChange={(value) => setList('estimateNotes', value)}
          addLabel="Add estimate note"
        />
        <TextField
          label="Final project brief"
          value={draft.finalBrief}
          onChange={(value) => setText('finalBrief', value)}
          multiline
          rows={8}
        />
      </Group>
    </div>
  );
}
