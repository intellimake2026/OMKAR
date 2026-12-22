# Production visual release

The current visual release source lives in `exports/design-release/`, isolated from the rejected homepage experiment in the root workspace. Based on the restored original deployment with content and assets preserved.

Routes inspected: /, /processes, /machines, /capabilities, /requirements, /search, /processes/[slug], /learn, /learn/[lesson], /compare, /contribute, /about, /login, /signup, /admin/login, /admin and /auth/confirm. /process-library redirects to /processes. APIs remain unchanged.

Shared visual tokens and responsive rules are in app/design-system.css. The homepage retains its original hero and moves its three existing links below it. Process category grid has four desktop columns and two small-screen columns. MemberTools uses a native Account disclosure with keyboard access and Escape-to-close. Existing correction submission and admin authorization remain intact.

Deploy from this release directory, not the root workspace, until the experimental root changes have been reconciled.

## Library layout refresh — 2026-11-19

Implemented in `exports/design-release/`; not deployed in this task. Shared pale-blue/white/navy styling covers the portal catalogs and details. `ImportedProfile` now owns the single process title, Overview, Technical Profile and References anchors. It reuses the existing viewer, editable source boxes, full details and generated diagram. `ProfileReferences` reads the current Markdown instead of adding new source claims. Missing introductory sequences and missing illustrations have explicit fallbacks.

Homepage examples use `/search?q=...`; search indexes existing aliases, features and outcome labels while keeping result summaries concise. Homepage and Process Library link to `/compare`. Exact named capabilities link to the existing capability selector; capability records show documented core-process backlinks. No machine provision is inferred from a process relationship; this data remains missing.

Verification: production build, lint and TypeScript checks passed; existing tests 21 passed, 1 optional fixture skipped. Browser checks covered homepage/header, internal-profiles search, comparison selection, Milling stage controls and technical views, Injection Molding without an introductory sequence, capability backlinks and a 390px iframe viewport (menu and viewer). Public browsing/protected-write smoke checks passed. No authenticated admin publishing or credential changes were performed. Temporary mobile preview file removed after inspection.
Full-library runtime check also passed: all 45 process pages, Markdown profiles and illustrations; representative generated SVG downloads.

## Supabase keep-alive schedule — 2026-12-01

Prepared `exports/design-release/vercel.json` with `/api/health/database` scheduled `0 14 * * 1,4` (Monday/Thursday 14:00 UTC). No cron-job.org account is needed with Vercel scheduling. Not active: two cron-only production deployment attempts, reconstructed from all 125 original production source file hashes with only vercel.json changed, failed before building with `Resource provisioning failed` (`dpl_2ivBTef2gzx8mS61zMmQtDKEVemK`, `dpl_6itnhaBw4j382gJwK8SiverQk1pL`). Project cron definitions remain empty. The live alias was verified still pointing to `dpl_G6ieaTXLStWFUTQ8MmoAkuCZE8m5`. Pending design refresh was not deployed.

The production database health endpoint returned 503, and direct DNS lookup of the configured Supabase hostname returned ENOTFOUND. This does not establish whether the project is paused or deleted. Account-owner inspection is required to establish the cause; no database changes were attempted.

## 2026-12-11: Plain-English diagram proposals

Release source remains `exports/design-release`. `DiagramDocumentView` edits and previews literal strings for title, description, every input/output/parameter/step/capability label and body, illustration URL/alt/caption, and notes. Lists support add/remove/reorder. Raster artwork is replaceable, not a vector drawing editor. No model rewrites submitted text.

Authenticated `/api/process-edits` loads the current version and accepts a bounded, validated diagram. Admin POST uses `omkar_publish`; member POST stores a private `omkar_reports.proposal` snapshot with base version and original diagram. Admin approval uses `omkar_approve_diagram` to lock, version-check, publish a revision, and resolve the request atomically. Conflicts keep the proposal open. Declines leave content unchanged. Original source Markdown stays intact and is explicitly distinguished from current diagram content in full details and downloads.

Migration `004_diagram_proposals.sql` applied. SQL transaction tests passed with all test records rolled back: exact diagram publication, one revision, role restrictions, duplicate rejection, and stale approval rejection. New document/API tests cover literal text, safe URLs, empty/additional groups, SVG escaping, unauthorized and cross-origin writes, member submission, admin direct publishing, and stored-proposal approval. Browser verified admin login, all field groups, plain-text preview and cancel without publishing test content. Member flow tested at API boundary; no real member proposal was submitted through the browser.

### Same-day UI cleanup
Removed the homepage beginner banner and shared Complete process information accordion block (full-details view, references and downloads retained). Removed diagram reorder controls; add/remove and exact-text edits remain. Standardized interface labels to sentence case without mutating authored wording or technical acronyms. Added brief entrance/hover/connector motion with prefers-reduced-motion overrides.

Final production deployment for this change: `dpl_EeG5Pjc4fXUzbdGh4hm3KaqoFzsr`, READY, aliased to https://omkar-rust.vercel.app/. Production build passed. Live homepage/search/Milling/Turning checks returned 200 with removed sections absent. Browser verified live admin editor fields and absence of Move up/down, then canceled without publishing content. Public `/api/process-edits` access returns 401. Preview screenshot: `/tmp/omkar-updated-process-viewer.png`.

## 2026-12-21: Add new process
Added an Add new process link beside every process card and on detail pages, opening `/processes/new` with family preselected. New records use stable `process:slug` IDs, load through existing catalog/search/detail paths, and begin as Proposed. Admins publish directly; members create private proposals for existing atomic approval. Family/summary metadata travels inside the diagram's optional validated `catalog` object so existing approval SQL works without a migration. No new migration was applied; the attempted direct DB connection failed with tenant/user not found, and the API read check returned status 0. Live authenticated save remains unverified until Supabase recovers.

Tests cover custom-record validation, reconstruction from the existing approval envelope, reserved/duplicate slugs, permission checks, approval queuing, direct admin publication and version-conflict handling. Typecheck/lint passed. Original process content is not copied or overwritten when adding a record.

Deployment attempts `dpl_Gf96zbjhB37dkUL828EVHsWRddNz` and forced retry `dpl_2JyHKUgXfk9XtEebfiWgEx7mq75v` both failed before build with Resource provisioning failed. Add-new-process changes remain local and are NOT live.
