import {
  ArrowRight,
  BadgeCheck,
  Briefcase,
  CircleDashed,
  CircleHelp,
  ClipboardList,
  Code2,
  FileSearch,
  FileText,
  Lightbulb,
  ListChecks,
  Lock,
  MessageSquareText,
  Palette,
  PenLine,
  ScanSearch,
  ShieldCheck,
  Split,
  UsersRound,
} from 'lucide-react';
import type { ReactElement } from 'react';
import { Link } from 'react-router-dom';
import { ModeBadge } from '../components/ModeBadge.js';
import { useDocumentTitle } from '../hooks/useDocumentTitle.js';

const steps = [
  {
    icon: FileSearch,
    title: 'Paste the request',
    description:
      'Paste the client brief, email, or chat message exactly as received. Up to 50,000 characters — never silently truncated.',
  },
  {
    icon: Split,
    title: 'Separate facts from gaps',
    description:
      'Every requirement is classified as confirmed, unclear, or missing. Confirmed items must quote exact evidence from the original text.',
  },
  {
    icon: MessageSquareText,
    title: 'Ask better questions',
    description:
      'Get targeted client questions for every ambiguity, ranked by how much they block scope, estimation, and delivery.',
  },
  {
    icon: PenLine,
    title: 'Edit and export the brief',
    description:
      'Refine the generated brief, add assumptions explicitly, then copy it as Markdown for your proposal or project workspace.',
  },
];

const features = [
  {
    icon: BadgeCheck,
    title: 'Evidence verification',
    description:
      'The server checks every confirmed quotation against the original request. Invented or paraphrased evidence is rejected and the item is downgraded.',
  },
  {
    icon: ScanSearch,
    title: 'Gap detection',
    description:
      'Project-aware checks surface missing budgets, payment rules, shipping, catalogue detail, user roles, platforms, and more.',
  },
  {
    icon: CircleHelp,
    title: 'Prioritised questions',
    description:
      'Questions are specific, deduplicated, and linked to the requirement they unblock — ready to send to the client.',
  },
  {
    icon: ClipboardList,
    title: 'Deliverables you can trust',
    description:
      'A deliverable is only marked confirmed when it traces to a confirmed requirement. Everything else is proposed.',
  },
  {
    icon: ListChecks,
    title: 'Editable working brief',
    description:
      'Edit every section, add items, check off deliverables, and export clean Markdown. Changes autosave in this browser tab.',
  },
  {
    icon: Lock,
    title: 'Private by default',
    description:
      'No account and no database. Recent analyses live in sessionStorage and disappear when the tab closes.',
  },
];

const audiences = [
  {
    icon: Briefcase,
    title: 'Freelancers',
    description:
      'Turn a two-line message into a scoped brief before you quote. Protect your estimate from hidden checkout, content, and revision work.',
  },
  {
    icon: Code2,
    title: 'Developers',
    description:
      'See architecture-blocking gaps early. Separate what the client actually said from the features you would otherwise assume are included.',
  },
  {
    icon: Palette,
    title: 'Designers',
    description:
      'Replace subjective words like “modern” with references and acceptance criteria, so direction is agreed before exploration.',
  },
  {
    icon: Lightbulb,
    title: 'Consultants',
    description:
      'Run a structured discovery session from any raw request. Bring evidence-backed findings and a prioritised question list to the first call.',
  },
  {
    icon: UsersRound,
    title: 'Clients',
    description:
      'See exactly what is understood, what is still open, and what you need to decide — without reading a technical specification.',
  },
];

const principles = [
  {
    title: 'Assumptions become scope',
    body: 'A missing payment rule gets decided by whoever builds checkout, then reworked after launch.',
  },
  {
    title: 'Questions arrive too late',
    body: 'Budget, catalogue size, and launch date surface after the estimate, forcing painful renegotiation.',
  },
  {
    title: 'No evidence trail',
    body: 'When a client says “that is not what I asked for”, there is no exact quotation to anchor the conversation.',
  },
];

export function LandingPage(): ReactElement {
  useDocumentTitle('BriefReady — Clear project briefs from unclear requests');

  return (
    <div>
      {/* Hero */}
      <section className="relative overflow-hidden border-b border-line">
        <div className="surface-grid pointer-events-none absolute inset-0" aria-hidden="true" />
        <div className="relative mx-auto grid max-w-6xl gap-12 px-4 pb-16 pt-14 sm:px-6 lg:grid-cols-[1.05fr_0.95fr] lg:items-center lg:gap-16 lg:px-8 lg:pb-24 lg:pt-20">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="badge border-line bg-surface text-muted">
                <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                Evidence-first requirements analysis
              </span>
              <ModeBadge />
            </div>
            <h1 className="mt-5 text-[2.35rem] font-semibold leading-[1.08] tracking-tight text-ink sm:text-5xl lg:text-[3.35rem]">
              Turn a vague request into a brief you can actually trust.
            </h1>
            <p className="mt-5 max-w-xl text-[15px] leading-7 text-muted sm:text-base">
              BriefReady separates what the client explicitly said from what is unclear and what is
              missing. Every confirmed requirement is backed by an exact quote — never an invented
              assumption.
            </p>
            <div className="mt-8 flex flex-col gap-2.5 sm:flex-row">
              <Link to="/app/new" className="btn-primary px-5 py-2.5">
                Analyze a client request
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <a href="#how-it-works" className="btn-secondary px-5 py-2.5">
                <FileSearch className="h-4 w-4" aria-hidden="true" />
                How it works
              </a>
            </div>
            <p className="mt-5 flex items-start gap-1.5 text-xs leading-5 text-muted">
              <Lock className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              No login. No database. Analyses stay in this browser tab unless AI mode is configured.
            </p>
          </div>

          {/* Evidence illustration */}
          <div className="relative">
            <div className="card overflow-hidden">
              <div className="flex items-start justify-between gap-3 border-b border-line bg-surface-2/50 px-5 py-4">
                <div className="min-w-0">
                  <p className="section-kicker">Original request</p>
                  <p className="mt-1.5 text-xs leading-6 text-muted">
                    “I need a modern e-commerce website for my clothing business. It should be fast
                    and user-friendly. Complete it as soon as possible.”
                  </p>
                </div>
                <span className="shrink-0 rounded-md border border-line bg-surface px-2 py-1 font-mono text-[10px] text-faint">
                  input.txt
                </span>
              </div>

              <div className="space-y-2.5 p-5">
                <div className="rounded-lg border border-success-line bg-success-soft p-3">
                  <div className="flex items-center gap-2">
                    <BadgeCheck className="h-4 w-4 text-success" aria-hidden="true" />
                    <span className="text-xs font-semibold text-success">
                      Confirmed · E-commerce website
                    </span>
                  </div>
                  <p className="mt-1.5 border-l-2 border-success/30 pl-2.5 text-[11px] leading-5 text-ink/80">
                    Exact evidence: “I need a modern e-commerce website for my clothing business.”
                  </p>
                </div>

                <div className="rounded-lg border border-warning-line bg-warning-soft p-3">
                  <div className="flex items-center gap-2">
                    <CircleHelp className="h-4 w-4 text-warning" aria-hidden="true" />
                    <span className="text-xs font-semibold text-warning">
                      Unclear · “fast” performance
                    </span>
                  </div>
                  <p className="mt-1.5 pl-2.5 text-[11px] leading-5 text-ink/75">
                    No measurable target. Ask: what page load time and traffic must be supported?
                  </p>
                </div>

                <div className="rounded-lg border border-line bg-surface-2 p-3">
                  <div className="flex items-center gap-2">
                    <FileText className="h-4 w-4 text-muted" aria-hidden="true" />
                    <span className="text-xs font-semibold text-ink">Missing · Budget and payments</span>
                  </div>
                  <p className="mt-1.5 pl-2.5 text-[11px] leading-5 text-muted">
                    Not mentioned in the request. Highlighted as a gap — never invented.
                  </p>
                </div>
              </div>

              <div className="flex items-center justify-between border-t border-white/10 bg-[#191919] px-5 py-3 text-[11px] text-white/70">
                <span>Evidence verified against the original text</span>
                <span className="font-mono text-[#5eead4]">2 / 2 confirmed</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Problem */}
      <section className="border-b border-line bg-surface py-16">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <p className="section-kicker">The problem</p>
            <h2 className="section-title mt-2">Vague requests become expensive surprises.</h2>
            <p className="section-subtitle">
              Most project failures start before the first line of code: scope is guessed, missing
              details are filled in silently, and “fast” or “modern” is never defined.
            </p>
          </div>
          <div className="mt-8 grid gap-4 md:grid-cols-3">
            {principles.map((item, index) => (
              <div key={item.title} className="rounded-xl border border-line bg-canvas p-5">
                <span className="font-mono text-[11px] text-faint">0{index + 1}</span>
                <h3 className="mt-3 text-sm font-semibold text-ink">{item.title}</h3>
                <p className="mt-1.5 text-sm leading-6 text-muted">{item.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Three classification categories */}
      <section id="categories" className="border-b border-line py-16">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <p className="section-kicker">Three categories</p>
            <h2 className="section-title mt-2">Every statement lands in exactly one place.</h2>
            <p className="section-subtitle">
              There is no fourth bucket and no silent assumption. If the request does not support a
              fact, it cannot be shown as one.
            </p>
          </div>
          <div className="mt-9 grid gap-4 md:grid-cols-3">
            <article className="rounded-xl border border-line bg-surface p-5">
              <div className="flex items-center justify-between gap-3">
                <span className="flex h-9 w-9 items-center justify-center rounded-lg border border-success-line bg-success-soft text-success">
                  <BadgeCheck className="h-5 w-5" aria-hidden="true" />
                </span>
                <span className="badge border-success-line bg-success-soft text-success">
                  Confirmed
                </span>
              </div>
              <h3 className="mt-4 text-sm font-semibold text-ink">Explicitly stated</h3>
              <p className="mt-1.5 text-sm leading-6 text-muted">
                The client said it clearly. It needs an exact quotation from the original request and
                a confidence level.
              </p>
              <ul className="mt-3 space-y-1.5 text-xs leading-5 text-muted">
                <li>Exact evidence required</li>
                <li>Invented quotes are rejected</li>
                <li>Never inferred from context</li>
              </ul>
            </article>

            <article className="rounded-xl border border-line bg-surface p-5">
              <div className="flex items-center justify-between gap-3">
                <span className="flex h-9 w-9 items-center justify-center rounded-lg border border-warning-line bg-warning-soft text-warning">
                  <CircleHelp className="h-5 w-5" aria-hidden="true" />
                </span>
                <span className="badge border-warning-line bg-warning-soft text-warning">Unclear</span>
              </div>
              <h3 className="mt-4 text-sm font-semibold text-ink">Mentioned but ambiguous</h3>
              <p className="mt-1.5 text-sm leading-6 text-muted">
                Words like “modern”, “fast”, or “soon” describe intent, not acceptance criteria. Each
                becomes a focused question.
              </p>
              <ul className="mt-3 space-y-1.5 text-xs leading-5 text-muted">
                <li>Evidence linked where possible</li>
                <li>Reason and impact explained</li>
                <li>Specific clarification generated</li>
              </ul>
            </article>

            <article className="rounded-xl border border-line bg-surface p-5">
              <div className="flex items-center justify-between gap-3">
                <span className="flex h-9 w-9 items-center justify-center rounded-lg border border-danger-line bg-danger-soft text-danger">
                  <CircleDashed className="h-5 w-5" aria-hidden="true" />
                </span>
                <span className="badge border-danger-line bg-danger-soft text-danger">Missing</span>
              </div>
              <h3 className="mt-4 text-sm font-semibold text-ink">Absent but necessary</h3>
              <p className="mt-1.5 text-sm leading-6 text-muted">
                Budget, payment rules, launch dates, and other scope-critical facts are listed as gaps
                — never filled with a guess.
              </p>
              <ul className="mt-3 space-y-1.5 text-xs leading-5 text-muted">
                <li>No evidence or confidence attached</li>
                <li>Labelled “not specified”</li>
                <li>Converted into client questions</li>
              </ul>
            </article>
          </div>
        </div>
      </section>

      {/* Example analysis preview */}
      <section className="border-b border-line bg-surface py-16 sm:py-20">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <p className="section-kicker">Example analysis</p>
            <h2 className="section-title mt-2">A one-line request, separated honestly.</h2>
            <p className="section-subtitle">
              This is the exact sample request used inside the app. Nothing below is inferred beyond
              what the wording supports.
            </p>
          </div>

          <div className="mt-8 grid gap-5 lg:grid-cols-2 lg:items-start">
            <div className="card p-5">
              <p className="section-kicker">Client request</p>
              <blockquote className="mt-2 rounded-lg border border-line bg-canvas p-4 text-sm leading-7 text-ink">
                “I need a modern e-commerce website for my clothing business. It should be fast and
                user-friendly. Complete it as soon as possible.”
              </blockquote>
              <div className="mt-4 grid gap-2 sm:grid-cols-3">
                <div className="rounded-lg border border-success-line bg-success-soft px-3 py-2">
                  <p className="text-lg font-semibold tabular-nums text-success">2</p>
                  <p className="text-[11px] font-medium text-success">confirmed</p>
                </div>
                <div className="rounded-lg border border-warning-line bg-warning-soft px-3 py-2">
                  <p className="text-lg font-semibold tabular-nums text-warning">4</p>
                  <p className="text-[11px] font-medium text-warning">unclear</p>
                </div>
                <div className="rounded-lg border border-danger-line bg-danger-soft px-3 py-2">
                  <p className="text-lg font-semibold tabular-nums text-danger">7</p>
                  <p className="text-[11px] font-medium text-danger">missing</p>
                </div>
              </div>
            </div>

            <div className="card p-5">
              <p className="section-kicker">What BriefReady returns</p>
              <div className="mt-3 space-y-2.5">
                <div className="rounded-lg border border-success-line bg-success-soft p-3">
                  <p className="text-xs font-semibold text-success">
                    Confirmed · E-commerce website for a clothing business
                  </p>
                  <p className="mt-1 border-l-2 border-success/30 pl-2.5 text-[11px] leading-5 text-ink/80">
                    Evidence: “I need a modern e-commerce website for my clothing business.”
                  </p>
                </div>
                <div className="rounded-lg border border-warning-line bg-warning-soft p-3">
                  <p className="text-xs font-semibold text-warning">
                    Unclear · Modern design, fast, user-friendly, ASAP
                  </p>
                  <p className="mt-1 pl-2.5 text-[11px] leading-5 text-ink/75">
                    Each vague term is linked to the sentence and turned into a focused question.
                  </p>
                </div>
                <div className="rounded-lg border border-line bg-surface-2 p-3">
                  <p className="text-xs font-semibold text-ink">
                    Missing · Budget, payments, catalogue, shipping
                  </p>
                  <p className="mt-1 pl-2.5 text-[11px] leading-5 text-muted">
                    No supporting statement found. No quotation is fabricated.
                  </p>
                </div>
              </div>
              <div className="mt-3 rounded-lg bg-ink p-3 text-[11px] leading-5 text-canvas/75">
                <p className="font-semibold text-canvas">Questions it will ask</p>
                <ul className="mt-1.5 space-y-1">
                  <li>What is your target launch date and approximate budget?</li>
                  <li>Which payment methods should the store support?</li>
                  <li>How many products and categories will you list?</li>
                </ul>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* How it works */}
      <section id="how-it-works" className="border-b border-line py-16 sm:py-20">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <p className="section-kicker">How it works</p>
            <h2 className="section-title mt-2">From raw text to a defensible brief.</h2>
            <p className="section-subtitle">
              Four steps, with a hard rule at the centre: if it is not in the request, it is not
              confirmed.
            </p>
          </div>
          <ol className="mt-10 grid gap-4 md:grid-cols-2 lg:grid-cols-4">
            {steps.map((step, index) => (
              <li key={step.title} className="card relative p-5">
                <span className="absolute right-4 top-4 font-mono text-xs font-semibold text-faint">
                  0{index + 1}
                </span>
                <span className="flex h-9 w-9 items-center justify-center rounded-lg border border-line bg-surface-2 text-muted">
                  <step.icon className="h-5 w-5" aria-hidden="true" />
                </span>
                <h3 className="mt-4 text-sm font-semibold text-ink">{step.title}</h3>
                <p className="mt-1.5 text-sm leading-6 text-muted">{step.description}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* Evidence promise */}
      <section id="evidence" className="border-b border-line bg-[#141413] py-16 text-white sm:py-20">
        <div className="mx-auto grid max-w-6xl gap-10 px-4 sm:px-6 lg:grid-cols-2 lg:items-center lg:px-8">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#5eead4]">The evidence rule</p>
            <h2 className="mt-3 text-2xl font-semibold tracking-tight sm:text-3xl">
              A quotation is never taken on faith.
            </h2>
            <p className="mt-4 text-sm leading-7 text-white/70">
              Language models can invent a convincing client quote. BriefReady does not trust them.
              The server strips submitted evidence down to its wording and checks it against the
              original request. If it is not there, the requirement cannot stay confirmed.
            </p>
            <Link to="/app/new" className="btn mt-7 bg-white text-[#191919] hover:bg-white/90">
              Try it on your own request
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="rounded-xl border border-emerald-400/30 bg-emerald-400/10 p-5">
              <h3 className="flex items-center gap-2 text-sm font-semibold text-emerald-300">
                <BadgeCheck className="h-4 w-4" aria-hidden="true" />
                Accepted
              </h3>
              <p className="mt-2 text-xs leading-6 text-white/70">
                An exact sentence or clause copied from the request, even if spacing or capitalisation
                differs.
              </p>
            </div>
            <div className="rounded-xl border border-rose-400/30 bg-rose-400/10 p-5">
              <h3 className="flex items-center gap-2 text-sm font-semibold text-rose-300">
                <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                Rejected
              </h3>
              <p className="mt-2 text-xs leading-6 text-white/70">
                Paraphrases, summaries, invented numbers, or anything that cannot be located in the
                original input.
              </p>
            </div>
            <div className="rounded-xl border border-white/15 bg-white/5 p-5 sm:col-span-2">
              <h3 className="text-sm font-semibold text-white">When evidence is rejected</h3>
              <p className="mt-2 text-xs leading-6 text-white/65">
                The item is reclassified from confirmed to unclear, the unsupported quotation is
                removed, and the validation summary tells you exactly what changed. Nothing is hidden.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="py-16 sm:py-20">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <p className="section-kicker">Built for real client work</p>
            <h2 className="section-title mt-2">
              Everything the brief needs — and nothing it does not.
            </h2>
          </div>
          <div className="mt-9 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {features.map((feature) => (
              <div key={feature.title} className="card p-5">
                <span className="flex h-9 w-9 items-center justify-center rounded-lg border border-line bg-surface-2 text-muted">
                  <feature.icon className="h-5 w-5" aria-hidden="true" />
                </span>
                <h3 className="mt-4 text-sm font-semibold text-ink">{feature.title}</h3>
                <p className="mt-1.5 text-sm leading-6 text-muted">{feature.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Who it is for */}
      <section className="border-t border-line bg-surface py-16 sm:py-20">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <p className="section-kicker">Who it is for</p>
            <h2 className="section-title mt-2">One clearer conversation, for both sides.</h2>
            <p className="section-subtitle">
              BriefReady is built for anyone who has to turn an informal request into work that can be
              estimated, designed, and delivered.
            </p>
          </div>
          <div className="mt-9 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {audiences.map((audience) => (
              <div key={audience.title} className="rounded-xl border border-line bg-canvas p-5">
                <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-line bg-surface text-muted">
                  <audience.icon className="h-4 w-4" aria-hidden="true" />
                </span>
                <h3 className="mt-3 text-sm font-semibold text-ink">{audience.title}</h3>
                <p className="mt-1.5 text-sm leading-6 text-muted">{audience.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-16 sm:pb-20">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <div className="overflow-hidden rounded-2xl border border-line bg-surface px-6 py-12 text-center sm:px-12">
            <h2 className="text-2xl font-semibold tracking-tight text-ink sm:text-3xl">
              Start with the request you already have.
            </h2>
            <p className="mx-auto mt-3 max-w-xl text-sm leading-6 text-muted">
              Paste an email, a chat thread, or a one-line idea. BriefReady will show you what is
              actually agreed — and what you still need to ask.
            </p>
            <div className="mt-7 flex flex-col justify-center gap-2.5 sm:flex-row">
              <Link to="/app/new" className="btn-primary px-5 py-2.5">
                Open the analyzer
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <Link to="/app/new?sample=1" className="btn-secondary px-5 py-2.5">
                Use the sample request
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
