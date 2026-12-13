import {
  ArrowLeft,
  ArrowRight,
  Check,
  ChevronDown,
  ChevronUp,
  ClipboardCopy,
  Download,
  FilePlus2,
  ListChecks,
  Plus,
  Printer,
  RotateCcw,
  Save,
  Sparkles,
  Trash2,
} from 'lucide-react';
import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactElement,
  type ReactNode,
} from 'react';
import { Link, useParams } from 'react-router-dom';
import { DeliverableStatusBadge, PriorityBadge } from '../components/Badges.js';
import { EmptyState, InfoNote } from '../components/Feedback.js';
import { useAnalyses } from '../context/AnalysisContext.js';
import { useCopy } from '../hooks/useCopy.js';
import { useDocumentTitle } from '../hooks/useDocumentTitle.js';
import type { BriefDraft, DeliverableDraft } from '../types/analysis.js';
import {
  BRIEF_SECTIONS,
  briefSectionMarkdown,
  buildBriefMarkdown,
  isSectionEdited,
  normalizeBriefDraft,
  risksAndConstraintsMarkdown,
  type BriefListSectionKey,
  type BriefSectionKey,
} from '../utils/brief.js';
import { cn } from '../utils/cn.js';
import { pluralize } from '../utils/format.js';

type SaveState = 'saved' | 'saving';

const metaByKey = new Map(BRIEF_SECTIONS.map((section) => [section.key, section]));

function metaFor(key: BriefListSectionKey): { title: string; description: string } {
  const meta = metaByKey.get(key);
  return meta ?? { title: key, description: '' };
}

function SectionHeader({
  title,
  description,
  edited,
  onCopy,
  onReset,
  copied,
  copyError,
  actions,
}: {
  title: string;
  description?: string;
  edited?: boolean;
  onCopy?: () => void;
  onReset?: () => void;
  copied?: boolean;
  copyError?: string | null;
  actions?: ReactNode;
}): ReactElement {
  return (
    <div className="flex flex-wrap items-start justify-between gap-2">
      <div className="min-w-0">
        <h2 className="flex flex-wrap items-center gap-2 text-sm font-semibold text-ink">
          {title}
          {edited ? (
            <span className="badge border-accent/25 bg-accent-soft text-accent-ink">Edited</span>
          ) : null}
        </h2>
        {description ? (
          <p className="mt-1 max-w-xl text-[11px] leading-5 text-muted">{description}</p>
        ) : null}
        {copyError ? (
          <p className="mt-1 text-[11px] text-danger" role="alert">
            {copyError}
          </p>
        ) : null}
      </div>
      <div className="flex shrink-0 flex-wrap items-center justify-end gap-1">
        {actions}
        {onCopy ? (
          <button
            type="button"
            className="btn-ghost btn-sm"
            onClick={onCopy}
            title="Copy this section as Markdown"
            aria-label={`Copy ${title} section`}
          >
            {copied ? (
              <Check className="h-3.5 w-3.5" aria-hidden="true" />
            ) : (
              <ClipboardCopy className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            {copied ? 'Copied' : 'Copy'}
          </button>
        ) : null}
        {onReset ? (
          <button
            type="button"
            className="btn-ghost btn-sm"
            onClick={onReset}
            disabled={!edited}
            title="Restore this section from the generated analysis"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            Reset section
          </button>
        ) : null}
      </div>
    </div>
  );
}

function ListEditor({
  sectionKey,
  copyText,
  items,
  onChange,
  onReset,
  edited,
  nested = false,
}: {
  sectionKey: BriefListSectionKey;
  copyText: string;
  items: string[];
  onChange: (items: string[]) => void;
  onReset: () => void;
  edited: boolean;
  nested?: boolean;
}): ReactElement {
  const { title, description } = metaFor(sectionKey);
  const { copied, copy, error: copyError } = useCopy();

  const update = (index: number, value: string): void => {
    onChange(items.map((item, itemIndex) => (itemIndex === index ? value : item)));
  };

  const move = (index: number, direction: -1 | 1): void => {
    const target = index + direction;
    if (target < 0 || target >= items.length) return;
    const next = [...items];
    const [moved] = next.splice(index, 1);
    if (moved === undefined) return;
    next.splice(target, 0, moved);
    onChange(next);
  };

  return (
    <section id={`brief-${sectionKey}`} aria-labelledby={`brief-${sectionKey}-title`}>
      <div id={`brief-${sectionKey}-title`}>
        <SectionHeader
          title={title}
          description={description}
          edited={edited}
          onCopy={() => void copy(copyText)}
          onReset={onReset}
          copied={copied}
          copyError={copyError}
        />
      </div>

      <div className="mt-3 space-y-2">
        {items.length === 0 ? (
          <p className="rounded-lg border border-dashed border-line px-3 py-2.5 text-[11px] text-muted">
            No items yet. Add one if it is supported by the request or an explicit decision.
          </p>
        ) : (
          items.map((item, index) => (
            <div key={`${sectionKey}-${index}-${items.length}`} className="flex items-start gap-1.5">
              <span className="mt-2.5 w-4 shrink-0 text-right font-mono text-[10px] text-faint">
                {index + 1}
              </span>
              <textarea
                className="textarea min-h-[2.4rem] py-2 text-[13px]"
                rows={1}
                value={item}
                placeholder={`Add to ${title.toLowerCase()}…`}
                onChange={(event) => update(index, event.target.value)}
                aria-label={`${title} item ${index + 1}`}
              />
              <div className="flex shrink-0 flex-col">
                <button
                  type="button"
                  className="flex h-6 w-6 items-center justify-center rounded text-faint hover:bg-ink/5 hover:text-ink disabled:opacity-25"
                  onClick={() => move(index, -1)}
                  disabled={index === 0}
                  aria-label={`Move ${title} item ${index + 1} up`}
                >
                  <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  className="flex h-6 w-6 items-center justify-center rounded text-faint hover:bg-ink/5 hover:text-ink disabled:opacity-25"
                  onClick={() => move(index, 1)}
                  disabled={index === items.length - 1}
                  aria-label={`Move ${title} item ${index + 1} down`}
                >
                  <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
              <button
                type="button"
                className="mt-1 flex h-6 w-6 shrink-0 items-center justify-center rounded text-faint hover:bg-danger-soft hover:text-danger"
                onClick={() => onChange(items.filter((_, itemIndex) => itemIndex !== index))}
                aria-label={`Remove ${title} item ${index + 1}`}
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          ))
        )}
      </div>

      <button type="button" className="btn-ghost btn-sm mt-2" onClick={() => onChange([...items, ''])}>
        <Plus className="h-3.5 w-3.5" aria-hidden="true" />
        Add item
      </button>
      {nested ? null : <span className="sr-only">{title} section</span>}
    </section>
  );
}

function DeliverablesEditor({
  deliverables,
  copyText,
  onChange,
  edited,
  onReset,
}: {
  deliverables: DeliverableDraft[];
  copyText: string;
  onChange: (deliverables: DeliverableDraft[]) => void;
  edited: boolean;
  onReset: () => void;
}): ReactElement {
  const { copied, copy, error: copyError } = useCopy();
  const { title, description } = metaFor('deliverables');

  const update = (index: number, patch: Partial<DeliverableDraft>): void => {
    onChange(
      deliverables.map((deliverable, itemIndex) =>
        itemIndex === index ? { ...deliverable, ...patch } : deliverable,
      ),
    );
  };

  return (
    <section id="brief-deliverables" aria-labelledby="brief-deliverables-title">
      <div id="brief-deliverables-title">
        <SectionHeader
          title={title}
          description={description}
          edited={edited}
          onCopy={() => void copy(copyText)}
          onReset={onReset}
          copied={copied}
          copyError={copyError}
        />
      </div>

      <div className="mt-3 space-y-3">
        {deliverables.length === 0 ? (
          <p className="rounded-lg border border-dashed border-line px-3 py-2.5 text-[11px] text-muted">
            No deliverables recorded. Add the agreed outputs below.
          </p>
        ) : (
          deliverables.map((deliverable, index) => (
            <div key={deliverable.id} className="rounded-lg border border-line p-3">
              <div className="flex items-start gap-3">
                <input
                  type="checkbox"
                  className="mt-2 h-4 w-4 rounded border-line accent-accent focus:ring-accent"
                  checked={deliverable.checked}
                  onChange={(event) => update(index, { checked: event.target.checked })}
                  aria-label={`Mark deliverable ${deliverable.title || index + 1} complete`}
                />
                <div className="min-w-0 flex-1 space-y-2">
                  <input
                    className="input py-2 text-[13px] font-medium"
                    value={deliverable.title}
                    onChange={(event) => update(index, { title: event.target.value })}
                    aria-label={`Deliverable ${index + 1} title`}
                  />
                  <textarea
                    className="textarea py-2 text-xs"
                    rows={2}
                    value={deliverable.description}
                    onChange={(event) => update(index, { description: event.target.value })}
                    aria-label={`Deliverable ${index + 1} description`}
                  />
                  <div className="flex flex-wrap items-center gap-2">
                    <DeliverableStatusBadge status={deliverable.status} />
                    <PriorityBadge priority={deliverable.priority} />
                  </div>
                </div>
                <button
                  type="button"
                  className="flex h-6 w-6 shrink-0 items-center justify-center rounded text-faint hover:bg-danger-soft hover:text-danger"
                  onClick={() => onChange(deliverables.filter((_, itemIndex) => itemIndex !== index))}
                  aria-label={`Remove deliverable ${deliverable.title || index + 1}`}
                >
                  <Trash2 className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            </div>
          ))
        )}
      </div>

      <button
        type="button"
        className="btn-ghost btn-sm mt-3"
        onClick={() =>
          onChange([
            ...deliverables,
            {
              id: `deliverable-custom-${Date.now()}`,
              title: '',
              description: '',
              status: 'proposed',
              priority: 'medium',
              sourceRequirementId: null,
              checked: false,
            },
          ])
        }
      >
        <Plus className="h-3.5 w-3.5" aria-hidden="true" />
        Add proposed deliverable
      </button>
    </section>
  );
}

const supportingKeys: Array<Exclude<BriefListSectionKey, 'deliverables'>> = [
  'targetUsers',
  'confirmedScope',
  'technicalRequirements',
  'dependencies',
  'pendingDecisions',
  'assumptions',
];

const outline = [
  { href: '#brief-objectives', label: 'Objectives' },
  { href: '#brief-confirmedRequirements', label: 'Confirmed requirements' },
  { href: '#brief-requirementsToClarify', label: 'Requirements to clarify' },
  { href: '#brief-missingInformation', label: 'Missing information' },
  { href: '#brief-deliverables', label: 'Deliverables' },
  { href: '#brief-unresolvedQuestions', label: 'Client questions' },
  { href: '#brief-risks', label: 'Risks and constraints' },
  { href: '#brief-supporting', label: 'Supporting detail' },
];

export function BriefPage(): ReactElement {
  useDocumentTitle('Editable brief — BriefReady');
  const { id } = useParams<{ id: string }>();
  const { getRecord, updateBrief } = useAnalyses();
  const record = id ? getRecord(id) : undefined;
  const [draft, setDraft] = useState<BriefDraft | null>(null);
  const [original, setOriginal] = useState<BriefDraft | null>(null);
  const [saveState, setSaveState] = useState<SaveState>('saved');
  const [confirmReset, setConfirmReset] = useState(false);
  const resetTimeout = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pendingSave = useRef<{ id: string; draft: BriefDraft } | null>(null);
  const { copied, copy, error: copyError } = useCopy();
  const { copied: risksCopied, copy: copyRisks, error: risksCopyError } = useCopy();

  useEffect(() => {
    if (!record) {
      setDraft(null);
      setOriginal(null);
      return;
    }
    const generated = normalizeBriefDraft(undefined, record.analysis);
    setDraft(normalizeBriefDraft(record.briefDraft, record.analysis));
    setOriginal(generated);
    setSaveState('saved');
    // Reset only when the selected analysis changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [record?.id]);

  useEffect(() => {
    if (!record || !draft) return;
    pendingSave.current = { id: record.id, draft };
    setSaveState('saving');
    if (resetTimeout.current) clearTimeout(resetTimeout.current);
    resetTimeout.current = setTimeout(() => {
      updateBrief(record.id, draft);
      pendingSave.current = null;
      setSaveState('saved');
    }, 350);

    return () => {
      if (resetTimeout.current) clearTimeout(resetTimeout.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [draft]);

  // Flush a pending debounced save when the page unmounts (for example when the
  // user opens the results page immediately after typing).
  useEffect(
    () => () => {
      if (resetTimeout.current) clearTimeout(resetTimeout.current);
      const pending = pendingSave.current;
      if (pending) {
        updateBrief(pending.id, pending.draft);
        pendingSave.current = null;
      }
    },
    [updateBrief],
  );

  useEffect(() => {
    if (!confirmReset) return;
    const onKeyDown = (event: KeyboardEvent): void => {
      if (event.key === 'Escape') setConfirmReset(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [confirmReset]);

  const content = useMemo(() => (draft ? buildBriefMarkdown(draft) : ''), [draft]);

  if (!record || !draft || !original) {
    return (
      <div className="mx-auto max-w-2xl py-8">
        <EmptyState
          icon={Sparkles}
          title="This brief is not in the current session"
          description="Briefs are stored only in this browser tab. Run the original request again to recreate the analysis and brief."
          action={
            <div className="flex flex-col gap-2 sm:flex-row">
              <Link to="/app/new" className="btn-primary">
                <FilePlus2 className="h-4 w-4" aria-hidden="true" />
                New analysis
              </Link>
              <Link to="/app" className="btn-secondary">
                Back to overview
              </Link>
            </div>
          }
        />
      </div>
    );
  }

  const setSection = <K extends BriefSectionKey>(key: K, value: BriefDraft[K]): void => {
    setDraft((current) => (current ? { ...current, [key]: value } : current));
  };

  const resetSection = (key: BriefSectionKey): void => {
    setDraft((current) => {
      if (!current) return current;
      return { ...current, [key]: original[key] } as BriefDraft;
    });
  };

  const editedSections = BRIEF_SECTIONS.filter((section) =>
    isSectionEdited(draft, original, section.key),
  ).length;

  const completedDeliverables = draft.deliverables.filter(
    (deliverable) => deliverable.checked,
  ).length;

  const downloadMarkdown = (): void => {
    const blob = new Blob([content], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = `${(draft.projectTitle || 'project-brief')
      .replace(/[^a-z0-9]+/gi, '-')
      .toLowerCase()}.md`;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <div className="print-hidden flex flex-wrap items-center justify-between gap-2">
        <Link
          to={`/app/results/${record.id}`}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-muted transition-colors hover:text-ink"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          Back to results
        </Link>
        <span
          className={cn(
            'inline-flex items-center gap-1.5 text-[11px] font-medium',
            saveState === 'saved' ? 'text-success' : 'text-muted',
          )}
          role="status"
          aria-live="polite"
        >
          {saveState === 'saved' ? (
            <>
              <Check className="h-3.5 w-3.5" aria-hidden="true" />
              Saved in this tab
            </>
          ) : (
            <>
              <Save className="h-3.5 w-3.5 animate-pulse-soft" aria-hidden="true" />
              Saving…
            </>
          )}
        </span>
      </div>

      <div className="flex flex-col gap-5 border-b border-line pb-6 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <p className="section-kicker">Editable brief</p>
          <h1 className="mt-1.5 text-[1.65rem] font-semibold leading-tight tracking-tight text-ink sm:text-3xl">
            {draft.projectTitle || 'Project brief'}
          </h1>
          <p className="mt-2 max-w-xl text-sm leading-6 text-muted">
            Review the generated content, resolve open questions, and refine the wording before you
            share it.
          </p>
        </div>
        <div className="print-hidden flex shrink-0 flex-wrap gap-2">
          <button
            type="button"
            className="btn-secondary"
            onClick={() => void copy(content)}
            title="Copy the whole brief as Markdown"
          >
            {copied ? (
              <>
                <Check className="h-4 w-4" aria-hidden="true" />
                Copied
              </>
            ) : (
              <>
                <ClipboardCopy className="h-4 w-4" aria-hidden="true" />
                Copy brief
              </>
            )}
          </button>
          <button type="button" className="btn-secondary" onClick={downloadMarkdown}>
            <Download className="h-4 w-4" aria-hidden="true" />
            Download .md
          </button>
          <button type="button" className="btn-secondary" onClick={() => window.print()}>
            <Printer className="h-4 w-4" aria-hidden="true" />
            Print
          </button>
        </div>
      </div>

      {copyError ? (
        <p className="text-xs text-danger" role="alert">
          {copyError}
        </p>
      ) : null}

      <div className="print-hidden flex flex-wrap items-center gap-2">
        <span className="badge border-line bg-surface text-muted">
          <ListChecks className="h-3.5 w-3.5" aria-hidden="true" />
          {pluralize(editedSections, 'edited section')}
        </span>
        <span className="badge border-success-line bg-success-soft text-success">
          {completedDeliverables} / {draft.deliverables.length} deliverables checked
        </span>
        <span className="badge border-warning-line bg-warning-soft text-warning">
          {draft.unresolvedQuestions.length} open questions
        </span>
        <span className="badge border-line bg-surface text-muted">
          {draft.assumptions.length === 0
            ? 'No assumptions'
            : pluralize(draft.assumptions.length, 'assumption')}
        </span>
      </div>

      <div className="print-hidden">
        <InfoNote tone="warning">
          Editing the brief does not confirm the underlying requirement. Items that were unclear or
          missing stay unresolved until the client answers. Only add text to <strong>Assumptions</strong>{' '}
          when you intend to validate it explicitly.
        </InfoNote>
      </div>

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_15rem] xl:items-start">
        <article className="print-document overflow-hidden rounded-xl border border-line bg-surface">
          <div className="border-b border-line bg-surface-2/40 p-5 sm:p-8">
            <label htmlFor="brief-title" className="section-kicker">
              Project title
            </label>
            <input
              id="brief-title"
              className="mt-1 w-full rounded-lg border border-transparent bg-transparent px-0 py-1 text-2xl font-semibold tracking-tight text-ink transition-colors hover:border-line focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/15 sm:text-[1.75rem]"
              value={draft.projectTitle}
              onChange={(event) => setSection('projectTitle', event.target.value)}
              aria-label="Brief project title"
            />
            <label htmlFor="brief-overview" className="mt-4 block text-[11px] font-medium text-muted">
              Project overview
            </label>
            <textarea
              id="brief-overview"
              className="textarea mt-1 text-[13px]"
              rows={3}
              value={draft.projectOverview}
              onChange={(event) => setSection('projectOverview', event.target.value)}
              aria-label="Project overview"
            />
          </div>

          <div className="divide-y divide-line">
            <div className="p-5 sm:p-8">
              <ListEditor
                sectionKey="objectives"
                copyText={briefSectionMarkdown('objectives', draft)}
                items={draft.objectives}
                onChange={(items) => setSection('objectives', items)}
                edited={isSectionEdited(draft, original, 'objectives')}
                onReset={() => resetSection('objectives')}
              />
            </div>

            <div className="p-5 sm:p-8">
              <ListEditor
                sectionKey="confirmedRequirements"
                copyText={briefSectionMarkdown('confirmedRequirements', draft)}
                items={draft.confirmedRequirements}
                onChange={(items) => setSection('confirmedRequirements', items)}
                edited={isSectionEdited(draft, original, 'confirmedRequirements')}
                onReset={() => resetSection('confirmedRequirements')}
              />
            </div>

            <div className="p-5 sm:p-8">
              <ListEditor
                sectionKey="requirementsToClarify"
                copyText={briefSectionMarkdown('requirementsToClarify', draft)}
                items={draft.requirementsToClarify}
                onChange={(items) => setSection('requirementsToClarify', items)}
                edited={isSectionEdited(draft, original, 'requirementsToClarify')}
                onReset={() => resetSection('requirementsToClarify')}
              />
            </div>

            <div className="p-5 sm:p-8">
              <ListEditor
                sectionKey="missingInformation"
                copyText={briefSectionMarkdown('missingInformation', draft)}
                items={draft.missingInformation}
                onChange={(items) => setSection('missingInformation', items)}
                edited={isSectionEdited(draft, original, 'missingInformation')}
                onReset={() => resetSection('missingInformation')}
              />
            </div>

            <div className="p-5 sm:p-8">
              <DeliverablesEditor
                deliverables={draft.deliverables}
                copyText={briefSectionMarkdown('deliverables', draft)}
                onChange={(deliverables) => setSection('deliverables', deliverables)}
                edited={isSectionEdited(draft, original, 'deliverables')}
                onReset={() => resetSection('deliverables')}
              />
            </div>

            <div className="p-5 sm:p-8">
              <ListEditor
                sectionKey="unresolvedQuestions"
                copyText={briefSectionMarkdown('unresolvedQuestions', draft)}
                items={draft.unresolvedQuestions}
                onChange={(items) => setSection('unresolvedQuestions', items)}
                edited={isSectionEdited(draft, original, 'unresolvedQuestions')}
                onReset={() => resetSection('unresolvedQuestions')}
              />
            </div>

            <section id="brief-risks" className="p-5 sm:p-8" aria-labelledby="brief-risks-title">
              <div id="brief-risks-title">
                <SectionHeader
                  title="Risks and constraints"
                  description="Risks caused by unresolved information, kept separate from confirmed constraints."
                  onCopy={() => void copyRisks(risksAndConstraintsMarkdown(draft))}
                  copied={risksCopied}
                  copyError={risksCopyError}
                />
              </div>
              <div className="mt-4 grid gap-5 lg:grid-cols-2">
                <div className="rounded-lg border border-line bg-surface-2/40 p-3.5">
                  <ListEditor
                    sectionKey="constraints"
                    copyText={briefSectionMarkdown('constraints', draft)}
                    items={draft.constraints}
                    onChange={(items) => setSection('constraints', items)}
                    edited={isSectionEdited(draft, original, 'constraints')}
                    onReset={() => resetSection('constraints')}
                    nested
                  />
                </div>
                <div className="rounded-lg border border-line bg-surface-2/40 p-3.5">
                  <ListEditor
                    sectionKey="risks"
                    copyText={briefSectionMarkdown('risks', draft)}
                    items={draft.risks}
                    onChange={(items) => setSection('risks', items)}
                    edited={isSectionEdited(draft, original, 'risks')}
                    onReset={() => resetSection('risks')}
                    nested
                  />
                </div>
              </div>
            </section>

            <details id="brief-supporting" className="group p-5 sm:p-8">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-3 rounded-lg">
                <div>
                  <h2 className="text-sm font-semibold text-ink">Supporting detail</h2>
                  <p className="mt-1 text-[11px] leading-5 text-muted">
                    Optional sections for confirmed scope, users, technical requirements,
                    dependencies, pending decisions, and assumptions.
                  </p>
                </div>
                <ChevronDown
                  className="h-4 w-4 shrink-0 text-muted transition-transform group-open:rotate-180"
                  aria-hidden="true"
                />
              </summary>
              <div className="mt-5 space-y-6">
                {supportingKeys.map((key) => (
                  <div key={key} className="rounded-lg border border-line bg-surface-2/30 p-4">
                    <ListEditor
                      sectionKey={key}
                      copyText={briefSectionMarkdown(key, draft)}
                      items={draft[key]}
                      onChange={(items) => setSection(key, items)}
                      edited={isSectionEdited(draft, original, key)}
                      onReset={() => resetSection(key)}
                      nested
                    />
                  </div>
                ))}
              </div>
            </details>
          </div>

          <div className="border-t border-line bg-surface-2/40 px-5 py-3 text-[11px] text-muted sm:px-8">
            Prepared with BriefReady. Proposed and pending items are not agreed scope.
          </div>
        </article>

        <aside className="print-hidden space-y-4 xl:sticky xl:top-20">
          <div className="rounded-xl border border-line bg-surface p-4">
            <h2 className="text-[13px] font-medium text-ink">Document outline</h2>
            <nav className="mt-2.5 space-y-0.5" aria-label="Brief outline">
              {outline.map((item) => (
                <a
                  key={item.href}
                  href={item.href}
                  className="block rounded px-1.5 py-1 text-[11px] text-muted transition-colors hover:bg-ink/[0.04] hover:text-ink"
                >
                  {item.label}
                </a>
              ))}
            </nav>
          </div>

          <div className="rounded-xl border border-line bg-surface p-4">
            <h2 className="text-[13px] font-medium text-ink">Before you send</h2>
            <ul className="mt-2.5 space-y-2 text-[11px] leading-5 text-muted">
              {[
                'Every confirmed requirement still quotes exact evidence.',
                'Every open question has an owner or a planned follow-up.',
                'Confirmed deliverables trace to verified requirements.',
                'Assumptions are labelled and will be validated.',
                'No proposed item is presented as agreed scope.',
              ].map((item) => (
                <li key={item} className="flex gap-2">
                  <span className="mt-2 h-1 w-1 shrink-0 rounded-full bg-accent/70" aria-hidden="true" />
                  {item}
                </li>
              ))}
            </ul>
          </div>

          <div className="rounded-xl border border-line bg-surface p-4">
            <h2 className="text-[13px] font-medium text-ink">Brief actions</h2>
            <div className="mt-2.5 flex flex-col gap-1">
              <Link to={`/app/results/${record.id}`} className="btn-ghost btn-sm justify-start">
                <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                Review evidence
              </Link>
              <button type="button" className="btn-ghost btn-sm justify-start" onClick={downloadMarkdown}>
                <Download className="h-3.5 w-3.5" aria-hidden="true" />
                Download Markdown
              </button>
              <button
                type="button"
                className="btn-danger btn-sm justify-start"
                onClick={() => setConfirmReset(true)}
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                Reset entire brief
              </button>
            </div>
            <p className="mt-3 text-[10px] leading-4 text-faint">
              This brief autosaves to this browser tab. It is not uploaded, shared, or stored in a
              database. Copy or download it before closing the tab.
            </p>
            <Link to="/app/new" className="link mt-2 inline-flex items-center gap-1 text-[11px]">
              Run another analysis
              <ArrowRight className="h-3 w-3" aria-hidden="true" />
            </Link>
          </div>
        </aside>
      </div>

      {confirmReset ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/40 p-4">
          <div
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="reset-brief-title"
            className="w-full max-w-md rounded-xl border border-line bg-surface p-5 shadow-raised"
          >
            <h2 id="reset-brief-title" className="text-base font-semibold text-ink">
              Reset the entire brief?
            </h2>
            <p className="mt-2 text-sm leading-6 text-muted">
              This discards every edit in all sections and restores the generated analysis. The
              underlying requirements and evidence are unchanged.
            </p>
            <div className="mt-5 flex justify-end gap-2">
              <button type="button" className="btn-secondary" onClick={() => setConfirmReset(false)}>
                Cancel
              </button>
              <button
                type="button"
                className="btn-danger"
                onClick={() => {
                  setDraft(original);
                  setConfirmReset(false);
                }}
              >
                Reset brief
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
