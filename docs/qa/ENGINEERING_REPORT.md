# ResolveOps engineering report

**Historical initial implementation baseline.** The subsequent [final release review](FINAL_RELEASE_REVIEW.md) supersedes the counts, performance status, Linux-script verification, and release readiness below. This baseline is preserved as evidence of the original delivered work.

Assessment date: **December 10, 2026**. Implementation and verification were AI-assisted in the owner's local Windows workspace. This report distinguishes executed local checks from configured future delivery steps.

## Release assessment

ResolveOps is ready for local portfolio evaluation and owner review before repository publication. It has a working React/Spring application, persistent PostgreSQL workflows, a read-only recruiter demo, reproducible container builds, tested recovery, and study documentation. It is **not certified production-ready**. No GitHub repository, public demo, registry release, paid service, or remote CI run has been created.

Run `docker compose up --build -d` in the checkout, then open **http://localhost:8080** and select **Explore Live Demo**. The existing local stack is running. A new installation needs no administrator password to explore the read-only demo. Write workflows require an operator's private `.env`; see [operations](../deployment/OPERATIONS.md) and [README](../../README.md).

## Executed validation

| Check | Executed result | Evidence / reproduction |
|---|---|---|
| Clean backend build | PASS; 62 unit + 26 integration tests, zero failures/errors/skips | `backend/mvnw.cmd -f backend/pom.xml -B clean verify`; Surefire/Failsafe reports under `backend/target` |
| Coverage gate | PASS; **93.36% overall backend lines (1,138/1,219)**; business packages **94.84% (901/950)** | `backend/target/site/jacoco/index.html` and `jacoco.csv`; enforced whole-bundle minimum 80% |
| Real persistence/security integration | PASS against PostgreSQL and Redis Testcontainers | `backend/src/test/java/com/masterblastermedia/resolveops/PlatformIT.java` starts a real HTTP server and the complete filter chain |
| Frontend types/lint/build | PASS | `npm run typecheck`, `npm run lint`, multi-stage Docker build running `npm run build` |
| Frontend unit tests | PASS; **21 tests in 6 files** | `npm run test:coverage`; Vitest/Testing Library |
| Frontend unit coverage | **48.25% lines (69/143)** of instrumented/imported files | Not a whole-application coverage claim; unimported routes are not included. Browser tests cover additional workflows but are not merged into this percentage |
| Browser regression | PASS; **9 tests**, 3 each in Chromium, Firefox, WebKit | `frontend/tests/e2e/platform.spec.ts`; `npx playwright test` |
| Automated accessibility | PASS, no axe violations in tested light/dark dashboards across all three engines | WCAG 2 A/AA, 2.1 AA, 2.2 AA rule tags; not a WCAG conformance certification or full screen-reader audit |
| npm dependency audit | PASS, **0 vulnerabilities** | `npm audit --audit-level=high` on the locked frontend dependency tree |
| Runtime container/dependency scans | PASS, **0 HIGH/CRITICAL findings in each of backend, frontend, PostgreSQL, Redis** | Trivy 0.77 pinned digest; Java JAR dependency analysis included |
| Source secret review | PASS, **0 detected secrets** in the staged source archive | Trivy secret scanner with offline dependency analysis; `.env`, backups, build output and dependencies excluded from Git |
| Documentation links | PASS; **94 local Markdown links** resolved | Includes source references and all 14 interview documents; 60 numbered questions/answers verified |
| Fresh-volume installation | PASS; all services healthy, frontend HTTP 200, both Flyway migrations successful | Separate `resolveops-clean` Compose project, empty volumes, port 18080, built application images reused |
| Repeat startup | PASS; seed counts unchanged | 101 users (100 employees + demo), 10 departments, 500 tickets, 200 assets, 50 incidents, 30 articles before/after repeated startup |
| Backup restoration | PASS in a separate disposable database | PowerShell scripts restored 505 tickets, 205 assets, 102 users, and 2 migrations; live application data was not overwritten |
| Production Compose | PASS syntax/interpolation validation | `docker compose -f compose.production.yaml config --quiet` with private/temporary environment values; no public deployment performed |
| GitHub workflow static validation | PASS with Actionlint | Container digest `sha256:b1934ee5f1c509618f2508e6eb47ee0d3520686341fec936f3b79331f9315667`; not a remote workflow execution |

The clean-install verification reused images built from the final application source and downloaded dependencies already cached on this machine. It proves empty database initialization and service communication, not a second uncached internet download. Its disposable containers/volumes were removed afterward. The main local application remains available. Subsequent browser tests create more synthetic records, so its current counts exceed the initial backup and seed counts.

Business-package coverage above includes ticket (including SLA), incident, asset, knowledgebase, reporting, notification, user, and department packages. Tests exercise unauthorized resource access, internal-note visibility, CSRF, role checks, account deactivation, password recovery/replay, session revocation, rate limits, optimistic conflicts, incident rollback, article versions, policy cache eviction, and scheduled notification deduplication. Date tests cover holidays, time zones, weekends, and daylight-saving boundaries. Coverage does not establish absence of defects.

## Defects found and corrected

- JUnit 5 and Spring 7's JUnit 6 extension were incompatible. Integration tests now start Spring explicitly with `SpringApplicationBuilder`, preserving the requested JUnit 5 engine and real Testcontainers/HTTP verification. No test is disabled to hide the mismatch.
- Redis session persistence required the dedicated Spring Session starter. Redis-backed independent visitor sessions are exercised in browser tests.
- PostgreSQL `least(NULL, timestamp)` does not preserve NULL. Seeded unresolved tickets initially received resolution dates. Seed generation was corrected and Flyway V2 repairs existing records and adds a status/date consistency constraint. Fresh initialization verified both migrations.
- MUI defaults overrode sidebar styling; navigation markup and text/chart contrast also needed correction. Explicit themed styling, semantic navigation/headings, and accessible colors now pass the checked axe rules. Button color interpolation briefly produced inadequate contrast during a theme switch; button transitions now animate only box shadow. Reduced-motion preferences are respected.
- Initial upstream runtime images contained high/critical package findings. Java/Redis packages were upgraded to pinned patched versions; Nginx moved to a small pinned Alpine runtime with patched Nginx/system packages. PostgreSQL's obsolete Go-built `gosu` helper was removed and its entrypoint uses Alpine `su-exec`. Fresh-volume initialization verified privilege dropping and database startup with that change. No vulnerability ignore file or severity suppression was used.
- A scanner invocation using a Compose-reported image ID failed to resolve the local image. Scans were rerun successfully against the actual local image tags used by CI.
- Source secret scanning initially triggered unrelated Maven metadata requests and hit an upstream rate limit. Offline dependency analysis avoids those requests while leaving secret scanning enabled. The successful secret-only run is separate from the successful Java dependency vulnerability scan of the built backend image.

## Security status and boundaries

The [threat model and permissions matrix](../security/THREAT_MODEL.md) document the controls and residual risks. Authentication uses BCrypt and server-managed Redis sessions with HttpOnly/SameSite cookies, CSRF protection, login session rotation, and account-version revocation. Mutations enforce role and resource authorization server-side. Demo sessions are independent, expire, and cannot mutate shared records. SQL values are bound parameters; sort fields are allowlisted. Plain-text articles use React escaping. CSV cells neutralize spreadsheet formulas.

Scanning is point-in-time evidence, not a security guarantee. HIGH/CRITICAL was the container release threshold; lower-severity findings are not claimed absent. Trivy warned that Alpine 3.25 was not yet in its EOL metadata list while successfully analyzing the PostgreSQL image's packages. Re-scan before every release. Application authorization was tested but no external penetration test was performed.

Database/Redis ports are private. Java and Nginx run without root, on read-only filesystems with dropped capabilities. Local HTTP binds loopback only. Production needs an operator-managed TLS terminator, secure cookies, reviewed proxy configuration, secret management, least-privilege runtime database credentials, monitoring and backup retention. The current database identity also owns the schema; separating migration and runtime identities is a production gate. Audit records are protected through application permissions, not immutable against a database administrator.

## Architecture and performance decisions

See [architecture decisions](../architecture/DECISIONS.md), [data dictionary](../architecture/DATABASE.md), and [API guide](../development/API.md).

- A modular monolith keeps ticket/incident/asset transactions atomic without distributed coordination. Domain packages separate business responsibilities; explicit projections avoid exposing entities.
- Same-origin Nginx routing and server-side sessions avoid browser token storage and simplify logout/revocation.
- PostgreSQL aggregates dashboard/report data in SQL. Read projections avoid N+1 collection traversal; bounded pagination and allowlisted sort columns constrain requests. Important relationships and search/filter paths have indexes. No production-scale load or latency benchmark is claimed.
- Redis supplies sessions, atomic rate limits, and a five-minute SLA policy cache. After-commit events invalidate changed policies. Scheduled processing uses database locks and deduplication keys.
- React separates server state (TanStack Query), form state (React Hook Form/Zod), and small UI state. Routes are lazy loaded. Notification polling avoids an unnecessary push-connection subsystem at this scale.
- The frontend build still reports a large shared chunk (about 708 KB minified / 221 KB gzip before final small styling changes). This is a documented optimization opportunity; the warning threshold was not inflated to conceal it.

## Screenshots and usability evidence

These captures came from the real running application, not a mockup:

![Light dashboard](../screenshots/dashboard.png)

![Dark dashboard](../screenshots/dashboard-dark.png)

![Ticket queue](../screenshots/tickets.png)

![Mobile ticket queue](../screenshots/mobile.png)

Desktop/light/dark and mobile captures were visually inspected. Browser workflows cover login/logout, create/assign/resolve tickets with comments, incident escalation, asset assignment, knowledge publication, date-filter entry, demo write rejection, responsive navigation, and distinct visitor cookies. Report values and date semantics also have backend integration coverage. Automated accessibility findings were fixed; manual assistive-technology evaluation remains outstanding.

## Known limitations and release gates

1. One organization per deployment; the demo must contain only synthetic information. No tenant isolation or writable public demo workspaces are offered.
2. Password reset is administrator-mediated with one-use expiring tokens and private delivery; external email and self-service email verification are absent. No SSO, attachments, or rich-text editing.
3. CSV exports are bounded to 100 tickets/assets per request. Large asynchronous exports are future work. Support teams are department labels, not a separate membership model.
4. SLA schedules use a single daily window, weekday option, and configured holidays; complex rotating shifts and policy history are not modeled. Department/SLA settings use last-write-wins updates; version conflicts protect the principal business aggregates.
5. Some JDBC projection responses use snake_case while ticket DTOs use camelCase. This is documented; a future API revision should normalize naming with compatibility tests.
6. More frontend component coverage, comprehensive keyboard/screen-reader reviews, sustained concurrency/load tests, and production observability remain worthwhile work.
7. CI/GHCR are configured, with pinned actions and a release environment gate, but have **not run on GitHub**. The owner must approve publication and configure branch protection, release reviewers, repository permissions, and deployment secrets. No badges imply a nonexistent remote run.
8. Windows backup/restore scripts were executed. Linux shell equivalents are configured in CI but were not executed on this host.

The [14-file interview guide](../interview-preparation/PROJECT_OVERVIEW.md) includes 60 questions/answers, actual code references, and hands-on exercises. Its personal exercise log intentionally starts blank. Reading AI-assisted code does not establish independent authorship or proficiency; completing and explaining the exercises provides that evidence.
