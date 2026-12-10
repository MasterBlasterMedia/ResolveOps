# Implementation and validation log

## Phase 1 — Planning and architecture
Started from an empty workspace. Available tools: Git, Node 24.15, npm 11.12, Maven 3.9.16, JDK 25.0.3, Docker Desktop client 29.8.2 and Compose 5.6. The Docker engine initially was stopped. Java compilation targets release 21; container runtime will use Java 21. No remote repository or paid infrastructure has been created.

Architecture decisions: modular monolith, same-origin sessions, Flyway, read-only recruiter demo, domain packages, database aggregation, bounded notification polling. See `docs/architecture/DECISIONS.md`.

This log records executed verification as work progresses. A configured test or workflow is not evidence of a passing test.

The following entries consolidate the incremental work and final regression evidence from this implementation session. Integration and cross-browser testing crossed phase boundaries; these are not ten separate release certifications. Final measured results are in [the engineering report](ENGINEERING_REPORT.md).

## Phase 2 — Infrastructure

Completed the Maven Wrapper/Boot project, strict TypeScript/Vite project, PostgreSQL and Redis services, same-origin Nginx routing, Flyway schema, health checks, and persistent volumes. Affected: `backend/pom.xml`, `backend/.mvn`, `frontend/package*.json`, `compose*.yaml`, Dockerfiles and `infrastructure/`. Docker Desktop was started and the full stack built and became healthy. Runtime Java is 21; local compilation uses release 21 on the installed JDK. Dependency compatibility and exact versions are recorded in the architecture ADRs. Remaining at this stage: functional workflows, security, full browser validation.

## Phase 3 — Authentication

Implemented Redis-backed sessions, BCrypt, CSRF, role/resource authorization, rate limiting, session rotation, account-version revocation, generic reset requests and administrator-issued single-use reset tokens. Affected: backend `authentication`, `security`, `user`, frontend authentication/client/session hooks. Real integration tests cover unauthenticated/unauthorized access, CSRF, reset replay, deactivation, rate limits and revoked sessions. Fixed the missing dedicated session starter. Decision: no external email and no publicly shared administrator account. Remaining limitation: identity verification/private reset-token delivery is an operator responsibility.

## Phase 4 — Core business functionality

Implemented ticket state transitions and optimistic conflicts, transactional comments/history, incident escalation and related tickets, asset lifecycle/assignment/maintenance, employee/department management and relational integrity. Affected: backend domain packages, migrations, React ticket/resource features. Executed unit/Mockito tests and PostgreSQL integration tests for valid/invalid workflows, ownership, private notes, rollback, assignments and historical records. Decision: historical business records cannot be deleted through the application. Remaining scope: support teams are department labels; no independent team-membership model.

## Phase 5 — Advanced business functionality

Added configurable business-hour SLA calendars, scheduled deduplicated escalations, recipient-scoped notifications, warranty reminders, article versions/publishing and SQL-backed reporting. Affected: SLA classes in `ticket`, `knowledgebase`, `notification`, `reporting`, frontend dashboard/knowledge features. Executed calendar tests for weekends, holidays, time zones and DST; integration checks verify cache eviction, escalation deduplication, report access and article permissions. Decision: bounded polling, safe plain-text articles, Redis policy cache with after-commit invalidation. Remaining scope: simple daily working window, bounded exports and no rich text.

## Phase 6 — Frontend and UX/UI

Completed responsive navy navigation, protected/permission-aware routes, theme toggle, notification/account menus, forms/dialogs, tables, filtering, loading/error/empty states, charts and project explanation. Affected: `frontend/src`, SCSS modules and browser tests. Strict type checks, ESLint and production builds pass; 21 unit tests cover forms, authentication/client behavior, hooks, permissions and reusable components. Browser workflows pass in Chromium, Firefox and WebKit, including mobile navigation. Fixed MUI style overrides, semantic navigation/headings and contrast issues; removed button color interpolation that briefly lost contrast during theme switching. Remaining validation: broader assistive-technology review; automated checks do not certify WCAG compliance.

## Phase 7 — Security and performance

Added the threat model/permissions matrix, restrictive headers, parameterized queries, bounded lists/exports, allowlisted sorting, CSV formula protection, non-root read-only application containers and isolated networks. Affected: `docs/security`, Nginx, Dockerfiles, shared/security services. Executed role/resource attack-path tests, npm audit and Trivy scans. Remediated upstream package findings with pinned patched packages and a minimal Nginx image; replaced obsolete PostgreSQL `gosu` with `su-exec` and verified fresh initialization. Final four runtime images have zero HIGH/CRITICAL findings. No suppressed findings. Remaining: no load benchmark or external penetration test; separate database runtime/migration identities before sensitive production use.

## Phase 8 — QA/QC

Executed a clean Maven Wrapper build: 62 unit and 26 real-container integration tests, zero failures/errors/skips, 93.36% backend line coverage and a passing enforced 80% gate. Frontend: 21 unit tests, lint/types/build, plus 9 cross-browser end-to-end tests passed. Affected: `backend/src/test`, `frontend/tests`, coverage/build configuration. Fixed JUnit 5/Spring extension compatibility using explicit Spring startup and corrected a nullable seed timestamp bug with Flyway V2 and a database invariant. Light/dark axe checks pass on the tested dashboards. Remaining: frontend unit coverage is 48.25% of imported instrumented files, not comprehensive application coverage.

## Phase 9 — Documentation

Created README, architecture/ER diagrams, data dictionary, API/deployment/security guides, contribution/security/release files, real screenshots, this log, and final report. Added all 14 interview-preparation documents, 60 questions/answers and hands-on exercises with an intentionally blank personal completion log. Affected: root Markdown, `docs/` and screenshots. Screenshot inspection covered desktop/light/dark/mobile. Documentation identifies AI assistance, code references, limitations and operational responsibilities. Remaining: no public URL or remote CI badge is claimed.

## Phase 10 — Release preparation

Built the final containers, validated production Compose syntax, and started a separate Compose project with empty volumes. Both migrations passed; exact seed counts were 101 users, 10 departments, 500 tickets, 200 assets, 50 incidents and 30 articles. Repeated startup preserved all counts. Verified backup restoration into a disposable database with 505 tickets, 205 assets, 102 users and both migrations; the main database was not overwritten. The temporary clean-install project was removed afterward. Configured pinned GitHub Actions for compilation/tests/scans/backup verification and gated GHCR release tags. Local source/secret review and Conventional Commits complete the reviewable snapshot. Remaining release gates: owner-approved publication, GitHub branch/environment protections, actual remote CI, TLS/secrets/monitoring/backup operations for a public deployment. No remote was created or pushed.
## Final review follow-up

The original implementation phases above are retained. The subsequent independent review corrected verified workflow, session, export, date-form, accessibility, and outage-handling defects. Current results and release gates are in [FINAL_RELEASE_REVIEW.md](FINAL_RELEASE_REVIEW.md); the earlier test counts remain historical.
