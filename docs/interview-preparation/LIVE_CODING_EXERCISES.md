# ResolveOps live coding exercises

These are **uncompleted learning tasks**, not implemented product claims. Work on a personal branch, preserve the passing baseline, and commit each attempt. Use synthetic records only. Read [solution notes](LIVE_CODING_SOLUTIONS.md) only after attempting the exercise. Record your own decisions, failures, tests, and commit in [the exercise log](HANDS_ON_EXERCISES.md).

File paths below are relative to the repository root. Java domain files live under `backend/src/main/java/com/masterblastermedia/resolveops/`; backend integration tests are in `backend/src/test/java/com/masterblastermedia/resolveops/PlatformIT.java`.

## 1. Filter tickets by category

- **Business requirement:** A technician needs to see only networking requests.
- **Source files:** Java `ticket/TicketController.java`, `ticket/TicketService.java`; `frontend/src/features/tickets/TicketListPage.tsx`.
- **Expected behavior:** A category filter combines with search, ownership, priority, and pagination; changing it resets the page.
- **Approach:** Trace current predicates, introduce a bounded validated parameter, include it in the URL and query key, and make CSV honor it too.
- **Tests:** Combined filters, employee scope, absent category, invalid value, pagination reset, and export parity.
- **Common mistakes:** Filtering only the displayed page; interpolating SQL; forgetting the count query or CSV.
- **Concepts:** Request contracts, specification composition, server state, defense in depth.

## 2. Preserve a ticket draft locally in the component

- **Business requirement:** An accidental dialog close should not immediately discard a half-written request.
- **Source files:** `frontend/src/features/tickets/TicketForm.tsx`, `TicketListPage.tsx`.
- **Expected behavior:** Ask before discarding dirty fields; successful submission clears the draft. Do not persist ticket text across accounts.
- **Approach:** Use React Hook Form's dirty state and an accessible confirmation dialog.
- **Tests:** Cancel discard, confirm discard, clean form close, keyboard Escape, successful submission.
- **Common mistakes:** Browser local storage containing private content; intercepting only the Cancel button.
- **Concepts:** Form lifecycle, controlled state, accessibility, privacy boundaries.

## 3. Add an explicit ticket follow-up date

- **Business requirement:** Staff need a reminder date separate from the contractual SLA deadline.
- **Source files:** Java `ticket/Ticket.java`, `TicketDtos.java`, `TicketService.java`; `backend/src/main/resources/db/migration`; `frontend/src/features/tickets/TicketForm.tsx`.
- **Expected behavior:** Optional date persists and appears on detail; employees cannot change a staff-owned follow-up field; SLA dates remain unchanged.
- **Approach:** Add a new migration, explicit DTO field, authorization, and form control.
- **Tests:** Existing database upgrade, fresh migration, null date, staff edit, employee rejection, concurrent update.
- **Common mistakes:** Editing an applied migration; exposing the entity; overloading resolution_due_at.
- **Concepts:** Schema evolution, mass assignment, ownership, optimistic locking.

## 4. Explain a 409 without losing the user's edits

- **Business requirement:** Two technicians sometimes edit the same ticket.
- **Source files:** `frontend/src/features/tickets/TicketForm.tsx`, `frontend/src/services/api.ts`; Java `ticket/TicketService.java`.
- **Expected behavior:** A conflict offers a deliberate refresh while retaining a copy of unsaved edits for comparison. Never automatically replay a write.
- **Approach:** Branch on `ApiError.status`, load the current version separately, and show a clear comparison.
- **Tests:** Two sessions, one accepted write, one 409, no duplicate side effects, explicit refresh action.
- **Common mistakes:** Replacing the version and silently retrying; calling every error a conflict.
- **Concepts:** Concurrency, lost updates, HTTP semantics, recoverable UX.

## 5. Add optimistic locking to departments

- **Business requirement:** Concurrent department edits must not silently overwrite one another.
- **Source files:** Java `department/DepartmentController.java`; migrations; `frontend/src/features/resources/ResourceForm.tsx`.
- **Expected behavior:** Two updates with the same starting version produce one success and one conflict.
- **Approach:** Add a version column and request field, update with an ID/version predicate, increment atomically, remove the form's department version exception.
- **Tests:** Parallel HTTP requests, row count, one audit event, unauthorized caller, migration defaults.
- **Common mistakes:** Checking then updating in separate statements; incrementing version only in Java.
- **Concepts:** Compare-and-set, transaction isolation, backward-compatible migrations.

## 6. Reject an invalid SLA working window in the form

- **Business requirement:** Administrators need immediate feedback when the end hour is not after the start hour.
- **Source files:** `frontend/src/features/resources/ResourceForm.tsx`, `resourceDefinitions.ts`; Java `ticket/SlaPolicyController.java`.
- **Expected behavior:** Visible field error prevents submission, while backend validation still rejects bypasses.
- **Approach:** Add a cross-field validation rule specifically for SLA policies.
- **Tests:** Equal hours, reversed hours, valid daytime window, direct invalid HTTP request.
- **Common mistakes:** Comparing numeric strings lexicographically; weakening the server rule.
- **Concepts:** Zod refinements, layered validation, domain-specific UI.

## 7. Calculate resolution percentiles

- **Business requirement:** Managers want median and p95 resolution duration because averages hide outliers.
- **Source files:** Java `reporting/ReportingService.java`, `ReportingController.java`; `frontend/src/features/dashboard/DashboardPage.tsx`.
- **Expected behavior:** Reports expose duration percentiles for resolved tickets in the selected creation-date cohort, including consistent CSV values.
- **Approach:** Use PostgreSQL percentile aggregation; document NULL and small-sample behavior.
- **Tests:** Known hand-calculated data, unresolved exclusions, zero rows, scope, inclusive UTC date boundaries.
- **Common mistakes:** Percentiles of averages; averaging already aggregated departments; switching cohort semantics silently.
- **Concepts:** SQL statistics, requirements precision, reporting correctness.

## 8. Measure a candidate search index

- **Business requirement:** Search becomes slow on a much larger synthetic ticket dataset.
- **Source files:** Java `ticket/TicketService.java`; migrations; `scripts/performance.mjs`.
- **Expected behavior:** Produce before/after query plans and latency evidence; keep an index only if it helps the measured workload.
- **Approach:** Use a disposable database, generate a larger dataset, run ANALYZE, compare parameterized search and listing plans.
- **Tests:** Correct results unchanged, representative selective and nonselective terms, write cost, plan buffers and execution time.
- **Common mistakes:** Forcing index scans; benchmarking only 500 rows; publishing workstation throughput as production capacity.
- **Concepts:** EXPLAIN, selectivity, index cost, reproducible experiments.

## 9. Add asset warranty filters

- **Business requirement:** IT needs assets expiring in the next 30 days.
- **Source files:** Java `asset/AssetService.java`, `AssetController.java`; `frontend/src/features/resources/ResourcePage.tsx`.
- **Expected behavior:** A bounded date-window filter respects employee ownership and export scope; NULL warranties are excluded.
- **Approach:** Define inclusive calendar-date semantics before adding parameterized SQL and controls.
- **Tests:** Today, final day, one day outside, missing warranty, foreign employee asset, CSV parity.
- **Common mistakes:** Converting calendar dates through the browser's local time zone; applying the filter after pagination.
- **Concepts:** Date modeling, SQL predicates, authorization consistency.

## 10. Provide a notification “mark all read” command

- **Business requirement:** A recipient needs to clear their current unread inbox.
- **Source files:** Java `notification/NotificationController.java`, `NotificationService.java`; `frontend/src/layouts/Shell.tsx`.
- **Expected behavior:** Only the caller's existing notifications change; repeated calls are harmless; demo remains read-only.
- **Approach:** Use one recipient-scoped update and invalidate the notification query after success.
- **Tests:** Two users, repeat command, CSRF rejection, demo rejection, concurrent newly arriving notification semantics.
- **Common mistakes:** Taking an arbitrary recipient ID from the browser; updating every database row.
- **Concepts:** IDOR, idempotence, transaction boundaries, cache invalidation.

## 11. Link a knowledge article from a ticket's UI

- **Business requirement:** Staff should attach an existing published fix without crafting an API request.
- **Source files:** Java `knowledgebase/KnowledgeController.java`; `frontend/src/features/tickets/TicketDetailPage.tsx`, `frontend/src/features/knowledge/KnowledgePage.tsx`.
- **Expected behavior:** Authorized users select a visible article and link it using the existing API; employees never discover drafts.
- **Approach:** Inspect the existing controller contract, add a searchable accessible picker, and invalidate relevant details.
- **Tests:** Successful link, duplicate behavior, unauthorized write, hidden draft, keyboard selection.
- **Common mistakes:** Inventing a second link endpoint; client-only permission checks; unbounded article downloads.
- **Concepts:** API reuse, resource authorization, accessible composition.

## 12. Test a scheduled worker collision

- **Business requirement:** Two application instances must not send duplicate SLA alerts.
- **Source files:** Java `ticket/SlaMonitor.java`, `notification/NotificationService.java`; `PlatformIT.java`.
- **Expected behavior:** Concurrent worker invocations claim distinct eligible rows and preserve notification uniqueness.
- **Approach:** Set up controlled overdue rows and coordinate two threads with a barrier against real PostgreSQL.
- **Tests:** Exact escalation count, deduplication keys, no skipped eligible work after subsequent passes, rollback on failure.
- **Common mistakes:** Testing only sequential retries; sleeping and hoping requests overlap; mocking row locks.
- **Concepts:** SKIP LOCKED, scheduling, idempotence, integration testing.

## 13. Introduce an email outbox without sending mail

- **Business requirement:** Prepare reliable external delivery while keeping demonstration environments offline.
- **Source files:** Java `notification/NotificationService.java`, `ticket/TicketService.java`; migrations.
- **Expected behavior:** A transaction records an outbox item; a separate bounded worker marks simulated delivery with retries. Default remains disabled.
- **Approach:** Write the event atomically with the business record, use stable deduplication keys, and inject a fake transport.
- **Tests:** Transaction rollback, retry, crash after delivery before acknowledgement, disabled demo behavior.
- **Common mistakes:** Calling a mail API inside the database transaction; promising exactly-once external delivery.
- **Concepts:** Transactional outbox, eventual consistency, at-least-once processing.

## 14. Make backup verification fail on mismatched counts

- **Business requirement:** An operator needs evidence that a restore contains the expected relational data.
- **Source files:** `scripts/backup.ps1`, `scripts/backup.sh`, `scripts/restore-verification.ps1`, `scripts/restore-verification.sh`.
- **Expected behavior:** Generate a manifest from the same consistent backup snapshot and compare it to restored data; never overwrite the live database.
- **Approach:** Design snapshot consistency first, then compare counts and important invariants with nonzero exit on mismatch.
- **Tests:** Valid dump, truncated dump, deliberately wrong manifest, cleanup on failure, Windows and Linux binary handling.
- **Common mistakes:** Comparing live counts after concurrent writes; PowerShell text redirection corrupting a binary dump.
- **Concepts:** Recovery objectives, snapshot isolation, portable scripting.

## 15. Split runtime and migration database privileges

- **Business requirement:** The serving application should not own or alter its schema.
- **Source files:** `compose.production.yaml`, `backend/src/main/resources/application.yaml`, `backend/docker-entrypoint.sh`; Flyway migrations.
- **Expected behavior:** Migrations run under a separate identity; runtime CRUD works but runtime ALTER/DROP is denied.
- **Approach:** Define minimal grants, sequence migration before serving, inject distinct secret references, and preserve clean initialization.
- **Tests:** Fresh deployment, upgrade, CRUD, sequence access, failed DDL, failed migration prevents serving, restart.
- **Common mistakes:** Committing passwords; granting superuser to fix errors; racing migrations and startup.
- **Concepts:** Least privilege, deployment ordering, database security, secret management.

For each completed exercise, explain the requirement, demonstrate a failing test before the fix, show the smallest change that makes it pass, and state what you did not verify. Independent competence is demonstrated by your work and explanation, not by completing a checkbox in generated documentation.
