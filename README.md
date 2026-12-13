# BriefReady

**From vague requests to actionable project briefs.**

BriefReady is an AI-powered project brief review and requirement clarification platform. Paste an informal, incomplete, or confusing client request and BriefReady separates what the client actually said from what is unclear and what is missing — with exact evidence for every confirmed requirement.

The core rule is simple: **if it is not supported by the original request, it is not confirmed.** BriefReady never invents budgets, deadlines, technologies, users, features, or quotations.

---

## What it does

Given a raw client request, BriefReady produces:

1. **Confirmed requirements** — explicitly stated facts, each backed by an exact quotation from the input and a confidence level.
2. **Unclear requirements** — vague, subjective, ambiguous, or conflicting wording, with an explanation and a targeted client question.
3. **Missing requirements** — necessary information absent from the request. These carry no evidence and no confidence, and are never presented as facts.
4. **Evidence validation** — the server searches the original request for every confirmed quotation. Invented or paraphrased evidence is rejected and the affected item is downgraded to unclear.
5. **Confidence and risk indicators** — confidence (`high` / `medium` / `low`) and priority (`high` / `medium` / `low`) are separate concepts, each explained.
6. **Smart client questions** — deduplicated, prioritised High → Medium → Low, and linked to the gap they unblock.
7. **Deliverables checklist** — confirmed deliverables must trace to a verified confirmed requirement; everything else is clearly marked proposed.
8. **Editable project brief** — every section can be edited, checked off, reset, copied, downloaded, or printed. User edits are visually distinguished from generated content.
9. **20-section consultancy report** — Executive Summary through Final Project Brief, assembled from the same analysis, with confirmed, missing, assumed, proposed, and estimated items kept explicitly separate.

---

## Report and exports

Every analysis gets a full project report at `/app/report/:id`. The report is a real A4 document (210 × 297 mm) with a cover page, table of contents, running header/footer, page numbers, and automatic page breaks; tables repeat their header row and never split a row across pages.

- **Preview** — full document with page navigation, jump-to-page, zoom, fit-to-width, portrait/landscape, and visible page boundaries. The preview is the same DOM used for export.
- **Edit before export** — project title, executive summary, overview, problem statement, confirmed/missing/clarifying requirements, functional and non-functional requirements, roles, architecture, modules, workflow, database, security, risks, client questions, scope, assumptions, acceptance criteria, milestones, budget/timeline, and the final brief. Edits autosave in the browser tab; “Fill empty” regenerates missing fields without overwriting edits.
- **PDF** — real PDF built from the rendered A4 pages (jsPDF + html2canvas), so Devanagari text keeps its shaping and system-font fallback.
- **DOCX** — editable Word document (docx) with A4 sections, page-number fields, repeated table headers, and rows that cannot split across pages.
- **Print** — browser print uses the same A4 page boxes and hides the app chrome.
- **Markdown** — optional plain-text export generated from the same report model.

Only requirements with verbatim client evidence are labelled confirmed. Architecture, modules, security controls, milestones, budget, and timeline are labelled proposed or estimated unless the client confirmed them.

---

## Features

- Professional responsive SaaS interface (desktop, tablet, mobile) with light and dark themes.
- Landing page, workspace dashboard, new-analysis editor, results dashboard, editable brief editor, and a paginated A4 report editor/export view.
- Long-form input support (50,000 characters by default) with explicit over-limit handling — input is never silently truncated.
- Search, category filters, priority filters, and sorting on the results page.
- Evidence viewer that shows the exact supporting quotation and source position.
- Validation-correction log that tells you when evidence was rejected or a deliverable was downgraded.
- Copy individual sections, copy the full brief, download Markdown, print, and per-section reset.
- Autosaved brief drafts in `sessionStorage`; no account, database, or server-side history.
- Provider-independent AI adapter (`rules`, `openai`, `anthropic`) configured entirely on the server.
- Deterministic local rules mode that works without an API key and is clearly labelled as non-LLM analysis.
- Strict Zod request/output schemas, rate limiting, request-size limits, CORS allow-list, helmet headers, and safe error messages.
- Backend and frontend test suites (Vitest, Supertest, React Testing Library).

---

## Architecture

```
Browser (React + Vite SPA)
        │
        │  JSON over /api (same origin in production,
        │  Vite proxy in development)
        ▼
Express API (Node.js + TypeScript)
        │
        ├── Zod request validation
        ├── Rate limiting + CORS + security headers
        ├── Rules analyzer (deterministic, no key required)
        │       OR
        │   AI provider adapter
        │       ├── OpenAI-compatible /chat/completions
        │       └── Anthropic /messages
        │
        ├── Strict Zod output validation (+ one correction retry)
        ├── Evidence validation & classification/reclassification
        ├── Question deduplication and priority sorting
        ├── Deliverable verification
        └── Brief assembly
```

No database is used. The API keeps no request history. The browser stores recent analyses and brief drafts in `sessionStorage`, which is cleared when the tab closes. In AI mode the request text is sent to the single provider configured by the server operator; in rules mode no external request is made.

---

## Technology stack

| Layer     | Technology                                                       |
| --------- | ---------------------------------------------------------------- |
| Frontend  | React 19, Vite, TypeScript, Tailwind CSS, React Router, Lucide   |
| Exports   | jsPDF, html2canvas, docx                                         |
| Backend   | Node.js, Express 5, TypeScript, Zod                              |
| AI        | Provider interface with OpenAI-compatible and Anthropic adapters |
| Testing   | Vitest, React Testing Library, Supertest                         |
| Dev tools | npm, Git, ESLint-free TypeScript strict mode                     |

---

## Folder structure

```
briefready/
├── client/
│   ├── src/
│   │   ├── components/      # Layout, badges, cards, feedback, theme toggle
│   │   ├── context/         # Analysis session + theme providers
│   │   ├── hooks/           # Config, copy, document title
│   │   ├── pages/           # Landing, dashboard, new analysis, results, brief, report
│   │   ├── report/          # A4 viewer, pagination, block renderer, editor, report CSS
│   │   ├── services/        # API client + sessionStorage
│   │   ├── test/            # Fixtures and test setup
│   │   ├── types/           # Shared client-side analysis and report types
│   │   ├── utils/           # Brief/report models, Markdown, DOCX/PDF export helpers
│   │   ├── App.tsx
│   │   ├── index.css
│   │   └── main.tsx
│   ├── index.html
│   ├── tailwind.config.js
│   └── vite.config.ts
├── server/
│   ├── src/
│   │   ├── config/          # Environment parsing
│   │   ├── lib/             # Errors, HTTP helpers, fetch timeout, logger
│   │   ├── middleware/      # Validation, errors, rate limits, request IDs
│   │   ├── providers/       # AI adapter interface, OpenAI, Anthropic, prompt
│   │   ├── routes/          # /api/analyze, /api/validate, /api/health, /api/config
│   │   ├── services/        # Rules analyzer, AI service, evidence validation
│   │   ├── validators/      # Strict Zod schemas
│   │   ├── app.ts
│   │   └── index.ts
│   └── vitest.config.ts
├── .env.example
├── .gitignore
├── index.html               # Developer launcher only (not the app)
├── package.json
└── README.md
```

---

## Prerequisites

- Node.js **20.19 or newer** (required by the current Vite/Vitest toolchain)
- npm 10 or newer
- No database, Docker, or paid service is required for development mode
- Optional: an API key for OpenAI-compatible or Anthropic analysis

---

## Installation

From the repository root:

```bash
# 1. Install root tooling (concurrently)
npm install

# 2. Install client and server dependencies
npm run install:all
```

Alternatively install each workspace manually:

```bash
npm install
npm install --prefix server
npm install --prefix client
```

---

## Environment setup

Copy the example file and adjust values:

```bash
# Windows PowerShell
Copy-Item .env.example .env

# macOS / Linux
cp .env.example .env
```

The server loads `.env` from the repository root and from `server/` (if present). Existing environment variables always take precedence. Never commit a real `.env` or API key.

### Core variables

| Variable               | Default                                          | Purpose                                                |
| ---------------------- | ------------------------------------------------ | ------------------------------------------------------ |
| `PORT`                 | `4000`                                           | API/server port                                        |
| `NODE_ENV`             | `development`                                    | Runtime environment                                    |
| `CLIENT_ORIGIN`        | `http://localhost:5173,http://127.0.0.1:5173`    | Comma-separated browser origins allowed by CORS        |
| `TRUST_PROXY`          | `false`                                          | Set `true` only behind a trusted reverse proxy         |
| `MAX_INPUT_CHARS`      | `50000`                                          | Maximum accepted request length (500–200,000)          |
| `ANALYZE_RATE_LIMIT`   | `20`                                             | `/api/analyze` requests per window per IP              |
| `GLOBAL_RATE_LIMIT`    | `120`                                            | All `/api` requests per window per IP                  |
| `RATE_LIMIT_WINDOW_MS` | `900000`                                         | Rate-limit window (15 minutes)                         |

### AI variables

| Variable              | Default                 | Purpose                                                   |
| --------------------- | ----------------------- | --------------------------------------------------------- |
| `AI_PROVIDER`         | `rules`                 | `rules`, `openai`, or `anthropic`                         |
| `AI_MODEL`            | provider-dependent      | Model identifier                                          |
| `AI_API_KEY`          | empty                   | Server-side key. Never exposed to the browser             |
| `AI_BASE_URL`         | provider default        | Override for OpenAI-compatible gateways or proxies        |
| `AI_TIMEOUT_MS`       | `45000`                 | Provider request timeout                                  |
| `AI_MAX_OUTPUT_TOKENS`| `8192`                  | Maximum generated tokens                                  |
| `AI_TEMPERATURE`      | `0.2`                   | Sampling temperature                                      |
| `AI_JSON_MODE`        | `true`                  | Send `response_format: json_object` to OpenAI-compatible APIs |

### Default: rules mode (no API key required)

```env
AI_PROVIDER=rules
```

This runs a deterministic local analyzer on the BriefReady server. It detects explicit facts, common vague terms, contradictions, and project-type-specific gaps. It is **not** a full LLM assessment and the UI labels it as “Local rules mode” everywhere.

### OpenAI-compatible configuration

```env
AI_PROVIDER=openai
AI_MODEL=gpt-4.1-mini
AI_API_KEY=sk-...
AI_BASE_URL=https://api.openai.com/v1
```

Any endpoint that implements `POST {AI_BASE_URL}/chat/completions` with an OpenAI-compatible request/response shape can be used by changing `AI_BASE_URL` and `AI_MODEL`.

### Anthropic configuration

```env
AI_PROVIDER=anthropic
AI_MODEL=claude-sonnet-4-5
AI_API_KEY=sk-ant-...
AI_BASE_URL=https://api.anthropic.com/v1
```

If `AI_PROVIDER` is set to a real provider but `AI_API_KEY` is missing, the API returns a safe `503 AI_NOT_CONFIGURED` error. It never fabricates a successful analysis.

---

## Running locally

```bash
# Start API (http://localhost:4000) and Vite client (http://localhost:5173)
npm run dev
```

Or run them separately:

```bash
npm run dev:server   # tsx watch, http://localhost:4000
npm run dev:client   # Vite, http://localhost:5173
```

Open `http://localhost:5173`. Vite proxies `/api` to `http://localhost:4000`.

Useful checks:

```bash
curl http://localhost:4000/api/health
curl http://localhost:4000/api/config
```

---

## Commands

| Command                     | Description                                              |
| --------------------------- | -------------------------------------------------------- |
| `npm run install:all`       | Install server and client dependencies                   |
| `npm run dev`               | Run server and client together                           |
| `npm run dev:server`        | Run the API in watch mode                                |
| `npm run dev:client`        | Run the Vite dev server                                  |
| `npm run typecheck`         | TypeScript checks for server and client                  |
| `npm test`                  | Run server and client test suites                        |
| `npm run build`             | Compile the server and build the client                  |
| `npm start`                 | Start the compiled server and serve the built client     |
| `npm run test --prefix server` | Run backend tests only                                |
| `npm run test --prefix client` | Run frontend tests only                               |

---

## Production build

```bash
npm run build
npm start
```

`npm run build` compiles the server to `server/dist` and the SPA to `client/dist`. When `client/dist/index.html` exists, the Express app serves the static client and falls back to `index.html` for client-side routes. Open `http://localhost:4000`.

The client always calls relative `/api` paths, so the simplest deployment is a single origin: Express serves the built client and the API. For a split deployment, serve `client/dist` from a static host and reverse-proxy `/api` to this server under the same origin; add any other allowed origin to `CLIENT_ORIGIN`.

---

## API

All responses are JSON. Errors use a consistent shape:

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Please provide a project request to analyze.",
    "retryable": false,
    "details": [],
    "requestId": "..."
  }
}
```

| Method | Endpoint        | Purpose                                      |
| ------ | --------------- | -------------------------------------------- |
| POST   | `/api/analyze`  | Analyze a raw project request                |
| POST   | `/api/validate` | Re-run validation on an existing analysis    |
| GET    | `/api/health`   | Availability and safe AI configuration state |
| GET    | `/api/config`   | Safe public configuration only               |

### `POST /api/analyze`

```bash
curl -X POST http://localhost:4000/api/analyze \
  -H "Content-Type: application/json" \
  -d "{\"input\":\"I need a modern e-commerce website for my clothing business. It should be fast and user-friendly. Complete it as soon as possible.\"}"
```

Response shape:

```json
{
  "analysis": {
    "projectTitle": "E-commerce Website for a Clothing Business",
    "projectOverview": "...",
    "requirements": [
      {
        "id": "req-1",
        "title": "Project type: E-commerce Website",
        "description": "...",
        "category": "confirmed",
        "evidence": "I need a modern e-commerce website for my clothing business.",
        "confidence": "high",
        "priority": "high",
        "reason": "...",
        "evidenceStatus": "verified",
        "sourcePosition": { "start": 0, "end": 57 },
        "flags": ["explicit"]
      }
    ],
    "clientQuestions": [],
    "deliverables": [],
    "brief": {
      "objectives": [],
      "targetUsers": [],
      "confirmedScope": [],
      "technicalRequirements": [],
      "constraints": [],
      "dependencies": [],
      "risks": [],
      "pendingDecisions": [],
      "assumptions": []
    }
  },
  "validation": {
    "counts": { "confirmed": 2, "unclear": 4, "missing": 5 },
    "evidence": { "verified": 2, "rejected": 0, "notApplicable": 5 },
    "priorities": { "high": 6, "medium": 4, "low": 1 },
    "duplicateQuestionsRemoved": 0,
    "warnings": []
  },
  "meta": {
    "mode": "rules",
    "provider": "rules",
    "model": "briefready-rules-v1",
    "generatedAt": "2026-01-01T00:00:00.000Z",
    "durationMs": 12,
    "disclaimer": "Rule-based development mode..."
  }
}
```

### Status codes

| Status | Meaning                                                              |
| ------ | -------------------------------------------------------------------- |
| 200    | Success                                                              |
| 400    | Invalid JSON or request validation failure                           |
| 403    | Browser origin denied by CORS                                         |
| 404    | Unknown API route                                                    |
| 413    | Request body exceeds the 2 MB parser limit                            |
| 429    | Rate limited                                                         |
| 502    | AI provider error, unreadable output, or repeatedly invalid structure |
| 503    | AI provider requested without an API key                              |
| 504    | AI provider timeout                                                  |
| 500    | Unexpected internal error (safe message only)                        |

---

## Evidence validation pipeline

1. The provider (rules or AI) returns a structured analysis.
2. The backend validates the full object against strict Zod schemas. Missing requirements must have `evidence: null` and `confidence: null`; confirmed/unclear items require confidence; ids must be unique; questions must reference existing requirements.
3. For every confirmed or unclear item with evidence, the server normalizes case and whitespace and checks that the quotation exists in the original input. Wording and punctuation are preserved.
4. If a confirmed item's evidence is missing or cannot be found, the item is **reclassified as unclear**, confidence is set to low, the unsupported quotation is removed, and a warning is recorded.
5. Missing items always have evidence and confidence cleared and are labelled `not_applicable`.
6. Confirmed deliverables are downgraded to proposed unless their source requirement is confirmed and its evidence is verified.
7. Duplicate and orphaned questions are removed, then questions are sorted High → Medium → Low.
8. Empty or duplicate list values in the brief are removed. Assumptions are never invented.

These corrections are shown in the Results dashboard under **Validation corrections**, so nothing is changed silently.

---

## Testing

```bash
npm test
# or individually
npm run test --prefix server
npm run test --prefix client
```

Coverage includes:

- Reference e-commerce request classification (confirmed, unclear, missing).
- Extremely vague input (`Make me a good app.`).
- Conflicting page-structure requirements.
- Invented evidence rejection and reclassification.
- Invalid / repeatedly invalid AI JSON and one-retry behaviour.
- Provider timeout and missing API key handling.
- Empty and over-limit input.
- Duplicate question removal and priority ordering.
- Deliverable confirmed/proposed separation.
- Assumption separation.
- Editable brief autosave, section edits, copy-to-clipboard, results filtering, evidence rendering, and empty states.
- Session-only persistence and missing-analysis states.
- All 20 report sections in order, confirmed evidence versus missing reasons, proposed/estimate labelling, and ambiguous-requirement questions.
- Report draft normalisation: stored edits are preserved, empty fields are filled, and user deletions are not silently restored.
- A4 pagination: tables split between rows with a repeated header, lists split between items, and sections start on new pages.

Run TypeScript checks and the production build before release:

```bash
npm run typecheck
npm run build
```

---

## Security and privacy

- AI keys exist only in server environment variables and are never sent to the browser.
- Every request body is validated with Zod; output is validated after generation.
- Input is bounded by `MAX_INPUT_CHARS` and the JSON body parser is limited to 2 MB.
- Rate limiting is applied globally and more strictly to `/api/analyze`.
- CORS is an explicit allow-list (`CLIENT_ORIGIN`), not a wildcard by default.
- Helmet sets security headers; `x-powered-by` is disabled.
- Error responses use safe messages and a request id; client request text is never logged.
- The MVP has no database. Analyses and brief edits are stored in the browser tab only and disappear when the tab closes.
- In AI mode, the request text is sent to the configured provider. The UI and `/api/config` disclose this.
- No accounts, billing, automatic client messaging, or project management are included.

---

## Troubleshooting

**`npm` cannot run in PowerShell (`npm.ps1 cannot be loaded`)**  
Use `npm.cmd` (for example `npm.cmd run dev`) or adjust the PowerShell execution policy. This is a local shell policy, not a project issue.

**VS Code Live Server shows a directory listing or a blank page**  
Live Server serves files as-is; it cannot compile the TSX in `client/src` or proxy `/api`, so it is the wrong tool for this project. Run `npm run dev` (or `npm.cmd run dev`) and open `http://localhost:5173`. The repository root contains a small `index.html` developer launcher so that opening the root with a static server shows these instructions instead of a directory listing; it is not the application.

**The client shows “Server offline” or “Could not reach the BriefReady server”**  
Start the API with `npm run dev:server`, confirm `http://localhost:4000/api/health`, and check that the Vite proxy target or your reverse proxy is correct.

**AI mode returns `503 AI_NOT_CONFIGURED`**  
Set `AI_API_KEY` on the server, or switch to `AI_PROVIDER=rules` for development mode.

**AI mode returns `502` or `504`**  
Check the provider model name, base URL, key permissions, account quota, and `AI_TIMEOUT_MS`. BriefReady deliberately fails rather than returning a fabricated analysis.

**CORS error in the browser**  
Add the exact browser origin (including port) to `CLIENT_ORIGIN` and restart the server.

**Analyses disappeared after closing the tab**  
This is expected. History is stored in `sessionStorage`, not a database. Copy or download the brief before closing the tab.

**Input is rejected as too long**  
Raise `MAX_INPUT_CHARS` on the server within the allowed 500–200,000 range. The UI reads the limit from `/api/config`; input is never silently truncated.

**The PDF export appears to hang**  
A 20+ page report is rasterised one page at a time to preserve Hindi shaping, so it can take a few minutes. The button shows `Exporting n/total`; leave the tab open until the download starts.

**Hindi text looks wrong in a file**  
The PDF uses the same browser-rendered pages as the preview, so it matches what you see. In DOCX, install a Devanagari font (`Nirmala UI` on Windows, `Noto Sans Devanagari` elsewhere) if the viewer substitutes glyphs. The browser preview itself needs a system Devanagari font.

**Print adds an extra blank page or clips the footer**  
In the print dialog, disable browser headers/footers, set margins to none/default, and enable background graphics if you want the cover gradient. The report pages already include their own margins, header, footer, and page numbers.

---

## Limitations

- Rules mode is deterministic pattern matching, not an LLM. It is intentionally labelled as such and cannot match the depth of a configured AI provider.
- No authentication, multi-user workspaces, database persistence, or collaboration in this MVP.
- `/api/validate` accepts a client-supplied analysis for validation; it is intended for inspection and testing, not as a trusted signed document.
- AI output quality depends on the configured provider and model. Evidence validation prevents unsupported quotations from remaining confirmed, but it cannot judge whether a legitimate quotation was interpreted correctly; review the brief before sending it.
- Rate limiting is in-memory and per process. A multi-instance deployment needs a shared store.
- The PDF export rasterises each A4 page, which keeps Hindi/Devanagari shaping correct but makes the PDF text non-selectable and non-searchable, and takes roughly 5–7 seconds per page. The preview shows progress; wait for it to finish.
- DOCX is the editable, text-based export. It uses Arial plus a Devanagari fallback (`Nirmala UI` / `Noto Sans Devanagari`); machines without a Devanagari font may substitute glyphs.
- Print output depends on the browser print dialog. Keep “Headers and footers” disabled and margins set to none / default; the report supplies its own A4 margins, headers, and page numbers.
- Report pagination is measured in the browser after fonts load. A very slow font load can delay the first render; the toolbar shows a progress state until layout is ready.

---

## License

This repository is provided for the BriefReady project. Add a license before distributing it publicly.
