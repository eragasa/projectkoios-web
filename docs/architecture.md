# Project Koios web architecture

## Status

Dual-surface foundation implemented: public publishing, a local single-operator
control center, API health status, global search, scientific review workspaces,
and a typed API client.

## Purpose

`projectkoios-web` is the reusable browser interface for Project Koios. It
presents application capabilities exposed by `projectkoios-api` and keeps human
review visible at system boundaries.

```text
Browser
    -> projectkoios-web
    -> HTTP / WebSocket contracts
    -> projectkoios-api
    -> Project Koios application services
```

The browser never reads a vault, SQLite database, extraction cache, or local
source file directly.

## Scope

The repository owns:

- browser routes and interaction design;
- reusable visual components;
- browser-side API clients and boundary types;
- server-state caching and request lifecycle display;
- accessibility and responsive behavior;
- browser unit, integration, and end-to-end tests.

It does not own:

- search, ingestion, publication, workflow, or vault semantics;
- direct filesystem access;
- backend persistence;
- deployment-specific directory names or lecture policy;
- canonical API schemas;
- authentication policy beyond implementing API contracts.

## Deployment profiles

The frontend has two build-time profiles:

- `public` is the fail-closed default. It contains the public home and publication
  catalog routes only.
- `control` contains those public routes plus the single-operator control center,
  private search, citation review, and literature review.

The profiles share a design system and public read models, but they are separate
deployment artifacts. Route omission in the public bundle is defense in depth, not
a substitute for the API boundary. The public API profile independently omits every
control endpoint and must be deployed separately from the loopback/private control
API.

## Technology

- TypeScript with strict type checking;
- React for UI composition;
- Vite for development and production builds;
- React Router for browser navigation;
- TanStack Query for server state;
- Vitest and Testing Library for component tests;
- Playwright for browser acceptance tests;
- `openapi-typescript` for generated boundary types when the API schema is
  available.

Local component state remains in React. Server state remains in TanStack Query.
A global client-state framework is not introduced until a concrete requirement
justifies it.

## Current modules

```text
src/
├── api/
│   └── client.ts
├── app/
│   ├── App.tsx
│   ├── AppProviders.tsx
│   ├── AppShell.tsx
│   └── deploymentProfile.ts
├── components/
│   ├── DisclosurePanel.tsx
│   ├── HealthIndicator.tsx
│   ├── KatexMarkup.tsx
│   └── ReviewPageHeader.tsx
├── features/
│   ├── citation-documents/
│   ├── citation-review/
│   ├── courses/
│   ├── dashboard/
│   ├── equation-review/
│   ├── literature-review/
│   ├── note-review/
│   ├── publishing/
│   ├── search/
│   └── transcripts/
├── test/
└── main.tsx
```

Features depend on the API client and reusable components. The API client does
not depend on React. Components do not import backend implementation packages.
Shared review primitives own presentation-only concerns such as headers, progress,
disclosure, bounded JSON display, and the single local KaTeX HTML sink. Equation
canonicalization, strict rendering policy, render-confirmation state, provenance
projection, and acceptance rules remain feature-local rather than configurable generic
components.

## Local development process management

`scripts/startup.sh` and `scripts/shutdown.sh` supervise the local development
API and web processes. They keep PID files and append-only logs in ignored
`.run/` state.

The startup script:

- resolves sibling Project Koios repositories or explicit environment overrides;
- creates ignored empty runtime catalogs when the optional default course or project
  catalog is absent, without replacing an explicit path or existing file;
- starts the API with an explicit Python namespace path;
- starts Vite directly rather than through an extra npm process;
- rejects ports occupied by unmanaged processes;
- waits for health readiness;
- reuses already managed processes;
- cleans up only processes started by a failed invocation.

Shutdown validates the observed command before signaling a stored PID and stops
web before API. These scripts are development conveniences, not production
service supervision.

## API boundary

The development server proxies relative API paths to
`http://127.0.0.1:8000`. Production deployments should provide the API through
the same origin or configure `VITE_KOIOS_API_BASE_URL` at build time.

The public API contracts are:

```text
GET /health
GET /api/courses
GET /api/projects
GET /api/publications
GET /api/references
GET /api/references/{document_id}
GET /openapi.json
```

The control API additionally exposes a live read-only GitHubTask projection plus
private search, organizer, parsed-transcript display, transcript-review,
equation-review, citation-review, and literature-review contracts.
`src/api/schema.generated.ts` is generated from the control OpenAPI document, and
`src/api/client.ts` consumes its request and response types. One typed client can
support the superset while profile routing prevents public UI access. The API schema
remains authoritative; browser types are projections. A small refinement is
used for `/health` because the current backend schema exposes a generic string
mapping rather than a named health model.

The library consumes the generated API types. `src/api/referenceLibrary.ts` checks
response identity, counts, status and audience before caching. Both catalog and detail
accept only `not-established` or `recorded` for review evidence. Only CONTROL displays
that field. It cannot distinguish a technical record from a human decision and does
not grant access. PUBLIC requires eligible records, suppressed coverage, the public
search notice and absent private links. Invalid catalog members reject the entire
response. Refresh errors replace stale data; document metadata uses a fixed title.
CONTROL alone submits `GET /reference-search` and checks the exact query, ranks and
bounded continuation before displaying plain-text page matches. Only internal library
links are rendered. Processing resources and the existing `POST /search` workspace
are separate contracts. API composition remains responsible for authorization.

The parsed-transcript display consumes the control-only `GET /transcripts` catalog and
`GET /transcripts/{document_id}` detail projection. It preserves the owner's complete,
ascending page array without sorting or deriving identities, renders transcript text as
escaped preformatted text, and labels every document as automated and unreviewed. The
browser exposes no filesystem path, review disposition, acceptance, or evidence mutation.
A catalog can be empty; detail failures distinguish missing documents from malformed,
unavailable, and unexpected provider failures.

The citation-document control consumes the owner-ordered `GET /citation-documents`
projection. Literal citekeys, every occurrence identity, bibliography membership, key and
reference identity, document availability, private receipt/admission, terminal technical
ingestion, transcript availability, deferred Search indexing, and deferred human/scientific
acceptance remain separate browser labels. No-key source gaps remain a separate collection.
Only `not-observed` is presented as a missing document, and controls are rendered only for
exact server `allowed_actions` values.

`POST /citation-documents/{item_id}/source` sends one raw `application/pdf` body and
records a private custody receipt only. `POST /citation-documents/{item_id}/process-private`
is a separate synchronous local-operator command bound to the current projection, exact
identity item, and receipt. Local request-pending UI is not an owner queue or running state.
Terminal `FAILED` and `INDETERMINATE` outcomes expose no transcript or automatic retry,
overwrite, or repair; indeterminate publication is labeled as requiring reconciliation.
Only `OPEN_TRANSCRIPT` with a nullable ready document identity links to the existing escaped
`/control/transcripts/:id` reader. The feature performs no TeX, BibTeX, Markdown, filename,
Search-index, path, rights, review, or acceptance interpretation. The adopted reviewed
artifact is recorded in the
[citation-document API contract](citation-document-api-contract.md).

The course reference-authority workspace consumes a dedicated five-route CONTROL
contract and remains separate from citation-document custody. `GET
/courses/{course_id}/references` provides one complete Courses-owned left projection;
the initial `dlsu.phy627m.gs1` scope must contain exactly 14 selections in its supplied
order, including typed unresolved items. Candidate identity, record observations,
active authorities, source assets, allowed actions, preview consequences, decisions,
and receipts remain References-owned.

Identity and canonical-asset review are sequential. Both dimensions use owner preview
POSTs followed by idempotent PUTs that bind the exact preview and preview-result IDs,
queue/item CAS identities, and current authority projections. Asset PUTs also bind the
owner-returned plan. The browser generates one UUID and UTC-second timestamp per intent
and freezes the complete request for byte-identical transport retries. Edits and every
409 discard the preview. Trusted actor fields are absent from browser requests and are
injected by the CONTROL API. See the adopted
[course reference-authority API contract](course-reference-authority-api-contract.md).

The equation-review workspace consumes the owner-backed schema-3 contract in the
deterministic control OpenAPI document. Durable queue, region-image, decision, render
confirmation, provenance, status, and typed failure DTOs come from
`src/api/schema.generated.ts`; the adopted boundary is documented in
[equation-review-api-contract.md](equation-review-api-contract.md). The browser preserves
owner ordering for the bounded 256-candidate projection, reports owner-projected counts,
and keeps stable opaque candidate selection in the URL. Previous, Next, and the accessible
candidate list all use the same deterministic order. Navigation requires explicit discard
when reviewer source, display mode, or note has changed.

The browser preserves the assisted proposal as exact immutable source, derives a reviewer
body only through a strict single-wrapper/no-normalization rule, and blocks ambiguous or
noncanonical source instead of guessing. It keeps reviewer LaTeX as editable source,
derives read-only Obsidian/MathJax-compatible Markdown, and uses local KaTeX `0.16.47`
only for an explicit, trust-disabled preview. Acceptance binds hashes of the exact
rendered inputs while the owner recomputes canonical Markdown. Unassisted candidates show
the owner-projected deterministic evidence but cannot render or accept a transcription.
A 404 means the requested identity is not configured, while typed 409 and 503 responses
preserve conflict, incomplete/malformed queue, and owner-availability semantics. No
production fixture or filesystem fallback supplies corpus data.

## Routing

```text
/                            public home
/courses                     public-safe course inventory
/projects                    public project catalog
/publications                public publication catalog
/library                     audience-specific references and CONTROL page search
/library/:documentId         bibliographic record for the active audience
/control                     private single-operator dashboard
/control/github              live read-only GitHubTask projection
/control/search              private retrieval UI
/control/organizer           private organizer status/event workspace
/control/note-review         fixture-backed note-review design prototype
/control/transcripts         read-only parsed-document catalog
/control/transcripts/:id     exact page-ordered transcript
/control/equation-review     private equation-review API boundary
/control/citation-documents  local/private citation-document control
/control/courses/references  course-scoped reference-authority workspace
/control/citation-review     private citation-review workspace
/control/literature-review   private literature-review workspace
```

Public routes set route-specific document titles and descriptions. The shared footer
links source, architecture, and license authority without adding a browser-side
mutation capability.

The `/control` routes exist only in the control build. Planned control routes include
repository health, tasks, decisions, agent runs, workflows, and release operations.
A route should be added only when its backend contract exists or when it is explicitly
a read-only prototype using fixtures. The note-review route is such a prototype: it
models proposal queues, provenance, precondition conflicts, managed-section previews,
diffs, and non-persistent review intent, but exposes no note-write or materializer-apply
capability. A future note integration must consume a contract from the note-owning
domain, keep review disposition separate from explicit apply, and revalidate the
destination precondition immediately before writing.

The parsed-transcript routes are not fixture-backed in production: they request the typed
API contract and render explicit loading, empty, not-found, malformed-provider,
provider-unavailable, and unexpected-failure states. Sanitized fixtures are confined to
tests. The public build omits both routes.

The citation-document route is likewise not fixture-backed. It consumes generated types
from the reviewed control OpenAPI, preserves owner item and occurrence ordering, escapes
all owner text, and keeps its local/private configured-operator boundary visible. It never
presents the control profile as authenticated remote-user proof. Search remains deferred.

The course reference-authority route is not fixture-backed and is present only in the
CONTROL profile. Its navigation is owned by the Courses page. It preserves the exact
owner queue, exposes no generic reference-authority route, presents no locally inferred
consequence preview, and writes no browser persistence. The PUBLIC route table and
Courses page omit the workspace and never fetch its authority projection.

The equation-review route is not fixture-backed: it requests the typed API contract,
renders explicit unconfigured, stale, concurrent, partial, queue-integrity, and
owner-unavailable states, and never reads corpus files directly. Human acceptance writes
include the displayed previous revision, exact assisted-proposal hash, canonical reviewer
source, display mode, and explicit local render hashes, but no browser review timestamp.

## Local-first behavior

- The default API endpoint is same-origin.
- Development traffic remains on loopback.
- No third-party analytics or font requests are included.
- User content is not sent to external services by the web application.
- Offline assets are bundled into the build.

## Deployment configuration

Reusable code does not contain personal profiles. A deployment may provide:

- API base URL;
- profile identifier;
- enabled feature flags;
- presentation preferences.

Private workspace configuration remains outside this repository. The API, not
the browser bundle, is responsible for resolving local vault paths.

## Error and loading states

Every server-backed view must expose:

- initial loading;
- successful empty result;
- successful populated result;
- recoverable API error;
- mutation-in-progress state;
- explicit confirmation before destructive actions.

A future write operation must display the target resource and server-side
validation before submission.

## Accessibility

- Routes use semantic headings and landmarks.
- Forms have programmatic labels.
- asynchronous status uses live regions where appropriate;
- keyboard navigation is supported;
- color is not the only status indicator;
- reduced-motion preferences are respected.

## Testing strategy

1. API-client tests verify HTTP contracts and errors.
2. Component tests verify rendering and interaction without a live backend.
3. Playwright tests exercise user-visible flows with controlled API responses.
4. TypeScript compilation validates internal and generated boundary types.
5. Production builds verify bundling and asset resolution.

Live API compatibility should later run as a separate contract test against
`projectkoios-api` OpenAPI output.

## Security boundary

The web application must treat API content as untrusted data. React escaping is
retained by default. Rendering raw HTML, Markdown, PDF links, or local paths
requires explicit sanitization and policy review.

The first control deployment is single-operator and local/private. It is not an
internet authentication system: the API and web server bind to loopback during local
startup, and the public deployment uses a separate public-profile API. The GitHubTask
view reads a bounded projection from the locally authenticated API process; the browser
never receives a GitHub credential and exposes no dispatch, retry, merge, or other
mutation control. A future
remote control deployment requires an explicit authentication, session, CSRF, CORS,
and audit design before exposure.

Browser profile checks are not authorization. Backend route omission and deployment
isolation enforce the current capability boundary.
