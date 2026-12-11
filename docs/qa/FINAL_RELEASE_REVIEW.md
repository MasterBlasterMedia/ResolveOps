# ResolveOps final release review

**Decision: CONDITIONAL GO — published portfolio/source release candidate; container and hosting gates remain.**

Reviewed December 10, 2026, in `C:/Projects/ResolveOps`. Target release: **v1.0.0**; local candidate: **v1.0.0-rc.1**. The existing application and original commit history were preserved. This review and its fixes were AI-assisted; the owner's independent learning work is not claimed complete.

The application is available at **http://localhost:8080**. Verified functional defects have been corrected and the local test suites pass. The owner approved public source publication on December 10, 2026. Source is now public at [MasterBlasterMedia/ResolveOps](https://github.com/MasterBlasterMedia/ResolveOps). The complete [remote CI run](https://github.com/MasterBlasterMedia/ResolveOps/actions/runs/48681082862) passed on published commit `562d1d3`; GHCR distribution and hosted TLS remain unverified. This is not approval to operate on confidential organizational data.

## Review scope and architecture

Reviewed the existing README/baseline engineering report, architecture/data model, both migrations, backend and frontend source, automated tests, Docker/Compose/Nginx configuration, CI workflow, security documentation, fourteen study guides, and Git history. Generated dependency trees and binary screenshots were assessed through metadata/scanners and visual inspection rather than treated as original source. [Changed-file inventory](REVIEW_FILE_INVENTORY.md).

The modular monolith, constructor injection, explicit DTOs, scalar aggregate references, transaction boundaries, JPA/JDBC combination, real Testcontainers harness, and same-origin session architecture remain appropriate for the demonstrated scope. No speculative pattern or service split was added. Query predicates and explicit projections avoid the reviewed relationship-traversal N+1 risk; no exhaustive query-count proof is claimed. The scheduler uses bounded locked claims and deduplication; policy cache eviction occurs after commit.

Small department/SLA controllers still contain straightforward SQL, some resource projections use maps/snake_case, and department/SLA edits remain last-write-wins. These are disclosed maintainability/concurrency limitations, not reasons to rewrite the platform. Separating the schema owner from the serving database identity is a production gate.

## Prioritized verified findings and fixes

| Priority | Finding | Corrected behavior / regression evidence |
|---|---|---|
| P1 | Operational cards omitted old outstanding tickets because they reused a 30-day creation cohort | Dashboard uses all authorized tickets for current cards; reports retain selected cohort. SQL fixture comparison covers old outstanding and today's resolutions |
| P1 | Expired browser sessions retained private query data and confusing failure states | API expiry signal clears private caches; 401/expired-CSRF paths tested without automatic write replay; cookie-expiry browser test recovers |
| P1 | Existing asset purchase/warranty timestamps could not populate HTML date inputs, blocking edits | Calendar-date normalization; new form mutation test and full maintenance/history browser workflow |
| P1 | Proxy address handling undermined intended client rate buckets | Private-proxy forwarding enabled, Nginx overwrites identities and clears `Forwarded`; forged-header check passed |
| P2 | Repeated edits to a reopened ticket reset the response timestamp | Reset only on transition to REOPENED; compare persisted timestamps before/after |
| P2 | Same-state RESOLVED/CLOSED edits bypassed resolution validation | Explanations required even without a state change; workflow regressions |
| P2 | Completed tickets could be manually escalated | Server rejects resolved/closed escalation; UI hides that action |
| P2 | Ticket CSV ignored assignment filtering and sort; report export omitted extra measures | Parameters now honored and report measure rows retained; filter regression and contract review |
| P2 | Incident/article search stripped wildcard characters and lacked a consistent bound | Literal escaping and 180-character limits; negative API tests |
| P2 | Invalid IANA zones returned server errors | Sanitized 400; API and administration-dialog regression |
| P2 | Database connection/transaction creation failures returned generic 500 | Sanitized 503; three MVC regressions plus actual PostgreSQL stop/start drill |
| P2 | Global search retained a later page and could appear empty | Pagination stored in URL and reset by new search; browser regression |
| P2 | Asset status chips had insufficient contrast; mobile tables lacked keyboard scroll access | Accessible info/warning colors and named focusable scroll region; axe/dialog and seven-width checks |
| P2 | Directory/history/notification failures were silent or unhandled | Visible errors/retry behavior; interrupted-read browser regression |
| P3 | Knowledge history only showed a version count | Expandable preserved version contents; affected cache invalidated after updates |
| P3 | Anonymous visitors lacked an inspectable project overview and some links implied publication | Public introduction, real screenshot, stack/architecture/testing context, local docs/API links; repository link enabled only after publication |
| P3 | Countdown and reporting labels could mislead | Periodic SLA countdown refresh; 31-day window and snapshot/cohort semantics stated explicitly |

During validation, test assertions were corrected to wait for responsive chart layout and complete menu unmount before auditing. A repeated-run search assertion now uses its full target title so accumulating synthetic VPN tickets cannot push the expected record off the first page. Accessibility rules were not disabled. A PowerShell recovery helper was corrected to decode problem JSON bytes and test session expiry on the protected ticket route; the application’s actual 503 response was then confirmed.

The final lockfile audit corrected two transitive version labels accidentally changed during the candidate-version edit. Their pinned resolved tarballs and integrity hashes were unchanged. Clean npm installation, frontend checks, and audit were rerun, and license metadata was regenerated from the corrected lockfile.

## Executed automated results

| Check | Final observed result | Reproduction / scope |
|---|---|---|
| Backend clean verify | **100 passed: 67 unit/MVC + 33 HTTP integration**, zero failures/errors/skips | `backend/mvnw.cmd -f backend/pom.xml -B clean verify`; real PostgreSQL/Redis Testcontainers |
| Backend line coverage | **93.51% (1,152 / 1,232)**; 80% gate passed | JaCoCo final formatted sources; coverage does not prove correctness |
| Frontend tests | **25 passed in 7 files** | `npm run test:coverage` |
| Frontend line coverage | **58.60% (126 / 215)** imported/instrumented lines | Not whole-application coverage; browser execution is not merged |
| TypeScript / lint / production build | PASS | Strict `tsc -b`, ESLint, Vite Docker build; large-chunk warning retained |
| Browser workflows | **14 passed: 8 Chromium, 3 Firefox, 3 WebKit** | Three core scenarios per engine; five expanded review scenarios on Chromium only |
| Accessibility | **0 axe violations in checked views** | Light/dark dashboards across engines; anonymous introduction and administrative asset dialog on Chromium |
| npm audit | **0 reported vulnerabilities** | Locked dependency tree, all severity counts zero |
| Runtime scans | **0 HIGH/CRITICAL findings in each of 4 images** | Trivy 0.77 pinned digest; Java dependencies included, lower severities not claimed absent |
| Entire reachable Git history / staged source | PASS, zero detected secrets | Every commit tree, not merely current files; no secret suppression |
| Git integrity / local links / CI syntax | PASS; 356 local Markdown links, zero missing targets; actionlint clean | Local checks only, not a remote Actions run |

Raw Maven, Vitest, Playwright, scan, build, and recovery outputs remain in ignored `.runtime`, `backend/target`, and frontend report directories. Portable performance/query-plan evidence is tracked under [evidence](evidence/performance.json). The final browser run used the disposable review stack after adding the private test operator; the benchmark used its original 101-user dataset before that addition. The [initial report](ENGINEERING_REPORT.md) is preserved as a historical baseline, not mixed with current counts.

Local Maven ran on the installed JDK 25 while compiling for Java 21. The packaged Temurin Java 21 runtime was exercised through the Docker/browser workflows. GitHub's Java 21 Maven job passed in [the first published run](https://github.com/MasterBlasterMedia/ResolveOps/actions/runs/48680456099).

## Functional QA matrix

| Module or failure | Evidence exercised |
|---|---|
| Authentication / logout / recovery | Real UI sign-in/logout; API CSRF, fixation/session independence, one-use reset/replay, deactivation and role-version revocation |
| People / departments / roles | Browser creates a department and technician; API activation, role changes, manager validation and history-preserving department changes |
| Tickets | Browser create/assign/work/comment/resolve; API close/reopen boundaries, employee restrictions, stale versions, exactly-one-winner parallel requests, private notes and notifications |
| Incidents | Browser creation/escalation; API stage transitions, required resolution, linked tickets and rollback |
| Assets | Browser creation/assignment/maintenance/date-preserving edit/history; API ownership, retirement, reassignment and conflict checks |
| SLA | Unit calendar/timezone/holiday/DST boundaries; API priority recalculation, cache-after-commit eviction, idempotent scheduled work, invalid policy input |
| Notifications | API recipient scope and transaction side effects; visible inbox/error handling; polling is implemented, external delivery is not |
| Knowledge | Browser publish/search; API draft permissions, preserved versions and ticket linking; plain-text rendering |
| Reporting / export / audit | Database aggregate comparisons, UTC cohort semantics, filtered CSV, formula handling, transaction/history assertions |
| Search / filters / pagination | API bounded/literal search and allowlisted sorts; browser global page reset, list navigation and disconnected-read retry |
| Demo isolation | Independent cookies/sessions and server-enforced read-only access; shared synthetic records, not writable tenant isolation |
| Dependency failure | PostgreSQL stopped: **503** safe response; restart: **200**; Redis/application restart: protected request **401**; **500 tickets** persisted |

These are specific tested paths, not a claim that every possible input or interactive state was exhaustively explored. API-only knowledge-ticket linking and asset-ticket relationships do not have a complete dedicated UI flow. Operator recovery, every dialog's focus order, and all assistive-technology combinations still warrant broader manual review.

## UX and accessibility

Verified dashboard and ticket workspace at **375, 390, 768, 1024, 1280, 1440, and 1920 px**, with no page-wide horizontal overflow after layout settles. Mobile tables scroll within a focusable region; navigation collapses. Keyboard Tab/Enter demo entry and table focus/scroll behavior are tested. Form labels, dialog names, status contrast, loading/error/empty states, and light/dark screenshots were reviewed. Real introduction desktop/mobile captures are in [screenshots](../screenshots/introduction.png).

Common paths are short: visitor → demo; tickets → new → save; record → edit → save; form errors preserve input. This is an interaction review, not a formal timed usability study. Manual NVDA/VoiceOver testing, comprehensive 200%/400% zoom, and all complex-dialog focus paths remain outstanding. No WCAG conformance certification is claimed.

## Docker and recovery

- `docker compose build --no-cache` succeeded for all four images. BuildKit's Maven download cache remained available; this is uncached image layers, not an empty upstream dependency cache.
- A separate empty-volume project initialized **500 tickets, 200 assets, 101 users, 50 incidents, 30 articles, 10 departments, and V1/V2 migrations**, without operator credentials.
- Health checks and dependency ordering passed. Java's PID 1 logs graceful shutdown; database records persisted after restarts. The outage/recovery outcomes above are reproducible with [recovery-check.ps1](../../scripts/recovery-check.ps1).
- Windows backup/restore queried **520 tickets, 219 assets, 106 users, two migrations** in a separate restored database. Linux shell backup/restore also restored **520 tickets**, executed in a pinned Docker CLI Linux container on Docker Desktop. Later browser-created records can increase counts.
- Java UID 10001 and Nginx UID 101 were verified; PostgreSQL/Redis daemon processes run under their service users. Application filesystems are read-only with tmpfs and dropped capabilities. Only loopback frontend ports are published.
- Production Compose rejects missing required secrets and defaults to secure cookies with demo/seed disabled. Public TLS, a standalone Linux host, ARM64, HA/failover, and production-constrained load are **not verified**.

The main local stack remains running. Disposable verification resources are removed after evidence collection. [Operations guide](../deployment/OPERATIONS.md).

## Performance and hosting

The bounded read benchmark executed **320 successful requests** against 500 synthetic tickets. At ten sessions, endpoint medians were **10.20–12.32 ms**, p95s **12.00–17.77 ms**, errors **0%**. Dashboard cold-context readiness median was **413 ms** on unthrottled localhost. Sampled Java memory peaked at **707.4 MiB**; the sum of individual runtime peaks was about **818 MiB**. Main and chart JS remain approximately 713 KB and 454 KB minified; gzip figures are calculated, not enabled transfer sizes. [Full method, plans, samples, and limits](PERFORMANCE_ASSESSMENT.md).

Recommend a **2-vCPU/4-GiB Linux VPS** with private Compose data services, an HTTPS terminator, CI-built immutable artifacts, and encrypted offsite backups if the owner accepts host administration. A current DigitalOcean example is **$24/month** before extras. Railway's usage model may be cheaper at light load; Render's comparable four-service compute subtotal is about **$48/month**. Proxmox requires existing equipment and a separately approved isolation/exposure design. [Verified pricing sources and comparison](../deployment/HOSTING_COMPARISON.md). No infrastructure was purchased or exposed.

## Documentation, license, and publication

README now leads with the requested project identity/stack, a wordmark, real captures, business behavior, architecture/ER diagrams, current evidence, setup, limitations, and roadmap. The anonymous introduction serves actual docs/API links without registration. All fourteen guides were updated; the new [fifteen exercises](../interview-preparation/LIVE_CODING_EXERCISES.md), [separate solution notes](../interview-preparation/LIVE_CODING_SOLUTIONS.md), and [timed walkthrough](../interview-preparation/PROJECT_WALKTHROUGH.md) preserve honest AI-assisted attribution.

Original source remains MIT licensed. Inventories cover **123 packaged Java libraries, 387 npm dependency entries, and runtime-image package declarations**. Redis 8's licensing and EPL/OS distribution considerations are explicitly documented. Public container distribution remains subject to notice/corresponding-source review. [License assessment](../deployment/LICENSING.md).

The repository was created publicly after explicit owner approval and an existence check, then all seven reviewed commits were pushed to `main` without rewriting history. The local `v1.0.0-rc.1` tag remains unpublished. The anonymous introduction now links to the public source.

GitHub's first run passed backend, frontend, and the full reachable-history secret scan. Container startup exposed a retired Alpine package pin (`nginx=1.30.8-r2`); the publication follow-up updates it to the available `1.30.9-r0`. The complete follow-up [run 48681082862](https://github.com/MasterBlasterMedia/ResolveOps/actions/runs/48681082862) passed: 100 backend tests on Java 21, 25 frontend tests, 14 browser scenarios across Chromium/Firefox/WebKit, clean Linux container builds, backup/restore, four HIGH/CRITICAL image scans, npm audit, and the full-history secret scan. The publishing job correctly skipped because this was a branch push, not a release tag. Alpine package repositories can retire exact versions even when the base image digest is pinned; maintainers must update and rescan pins, or retain a package mirror for long-term reproducibility.

The `release` environment requires approval from `MasterBlasterMedia`, with administrator bypass disabled. Self-review remains available for this single-owner project. Private vulnerability reporting is enabled, and GitHub secret push protection was observed enabled. The active `Protect main history` ruleset blocks deletion and force pushes on `main`, with no bypass actors. Pull-request review and required status checks are not enforced by this history-only rule. All 15 requested repository topics are set. Anonymous requests returned HTTP 200 for the repository, Actions page, badge, README, final review, architecture document, dashboard screenshot, and wordmark; GitHub renders both Mermaid diagrams. The local updated introduction passed its browser/accessibility/documentation/API/keyboard check. Full remote CI passed on `562d1d3`. The subsequent documentation/evidence commit runs the same workflow; its badge and Actions page expose the current status. GHCR publication remains subject to its distinct license/notice/source gate; no final `v1.0.0` release or paid hosting has been created.

## Remaining risks and decision conditions

**CONDITIONAL GO** is supported by actual workflow/security/concurrency regressions, passing suites, bounded measurements, and recovery evidence. No verified release-blocking application defect remains in the reviewed local scope.

Completed source-release conditions: owner approval, successful remote CI, and public link verification. Remaining conditions: binary-license obligations before GHCR; production database least privilege and host-specific TLS/proxy/secrets/backup/monitoring before public hosting. Additional limits include single organization, read-only synthetic demo, 100-row exports, simple SLA windows, no email/SSO/attachments, last-write-wins administrative settings, partial frontend unit coverage, limited accessibility/manual exploration, and no sustained capacity or external penetration test.

These conditions prevent describing the candidate as unconditionally production-ready. [Security assessment](../security/RELEASE_ASSESSMENT.md), [release notes](RELEASE_NOTES_v1.0.0-rc.1.md), and [roadmap](../development/ROADMAP.md).

## Final verification ledger

- All reachable source revisions plus the staged release snapshot: zero secrets detected by the pinned Trivy scanner. The final committed tree is rescanned before handoff.
- Four final runtime-image scans: zero HIGH/CRITICAL findings each; npm dependency audit: zero reported vulnerabilities.
- `git fsck --full`: no integrity errors; unreachable temporary archive trees are not published history.
- Documentation checker: 36 Markdown documents, 358 local links, zero missing targets. The pre-publication changed-file inventory contains 95 files relative to `77d9d82`. Publication follow-up updates the Nginx pin, public source links, README badge, reporting/operations/license documents, container inventory, and two real introduction screenshots.
- Pinned actionlint: exit 0 on the final workflow. Production Compose: missing secrets rejected; required synthetic values validate without exposing secrets.
- Local `main` and annotated `v1.0.0-rc.1` prepared at the reviewed release commit, preserving the original three commits and subsequent Conventional Commits. Public source publication subsequently received owner approval and completed; the candidate tag stays local. No final v1.0.0 tag or hosting purchase was performed.
- Publication approval and complete remote verification are complete; see [passing run 48681082862](https://github.com/MasterBlasterMedia/ResolveOps/actions/runs/48681082862). Historical local performance measurements remain tied to their recorded build/dataset; the small publication link and Nginx patch changes were not rebenchmarked.
