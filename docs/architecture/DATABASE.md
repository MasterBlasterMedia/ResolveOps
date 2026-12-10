# Database model and query design

The authoritative schema is [V1__business_schema.sql](../../backend/src/main/resources/db/migration/V1__business_schema.sql). [V2](../../backend/src/main/resources/db/migration/V2__enforce_resolution_consistency.sql) enforces agreement between ticket status and resolution timestamps. Flyway validates migration checksums; Hibernate uses `ddl-auto: validate` and never changes the schema.

| Table | Purpose and important constraints |
|---|---|
| departments | Unique business unit name, optional manager FK, support-team label; no destructive API |
| users | Unique email, BCrypt hash, constrained role, active flag, department FK, optimistic version; hashes never appear in DTOs |
| sla_policies | One row per priority; positive response/resolution targets, escalation threshold, IANA zone, weekday window, optional holiday dates |
| tickets | Requester, assignee, department, optional asset/incident FKs; validated status, deadlines, response and resolution dates; version and timestamps |
| ticket_comments | Ticket and author FKs, plain text, internal visibility flag, creation time |
| incidents | Staff owner, severity/stage, affected systems, escalation flag, resolution/root cause/review, version |
| assets | Unique asset tag and serial, type/status constraints, assignment FKs, purchase/warranty dates, version; assignment consistency check |
| knowledge_articles | Content, category, tags, publication state, author, current version |
| article_versions | Immutable snapshots with unique article/version pair and editing author |
| ticket_articles | Many-to-many join, composite primary key prevents duplicate links |
| audit_events | Actor/resource/action/detail/time; no update/delete API; resource identifiers are historical references |
| notifications | Recipient FK, message/link, read time, unique deduplication key |
| password_reset_tokens | SHA-256 token digest, user FK, expiry/used timestamps; no raw token stored |
| login_activity | User FK where known, result and time; no password, submitted email, or raw IP persisted |

## Relationships and concurrency

Requests and assignments are different user relationships. A technician may work on many tickets; an employee may request many tickets. Foreign keys use the default restrictive delete behavior to preserve history. Public endpoints intentionally expose no account, asset, incident, or ticket deletion operation.

Ticket and user aggregates use JPA; tickets use `@Version`. A client sends its expected version. JPA detects racing writes after the initial check. JDBC command handlers use `UPDATE ... WHERE id=? AND version=?` and require exactly one affected row. A stale write receives HTTP 409. Database changes, audit inserts, and notifications share a Spring transaction.

## Performance

Tickets are indexed by requester/creation time, assignee/status, status/priority, department, creation time, and unresolved resolution deadline. Comments and audits are indexed by their resource. Notification recipient/time lookups are indexed. Foreign-key relationships are represented by scalar identifiers in the ticket entity, so DTO conversion does not trigger lazy traversal. Joined projections retrieve asset, incident, and directory labels in one query.

Dashboard aggregations run `COUNT`, `FILTER`, grouping, and averages in PostgreSQL. Employee scope is part of the SQL predicate. Lists are bounded to 100 records with deterministic ordering; the UI uses pages of 20. Substring search is adequate for the seeded dataset but will need trigram/full-text indexes at larger volumes. Offset pagination is simple; keyset pagination is a future option for large audit histories.

The SLA worker selects at most 100 eligible tickets using `FOR UPDATE SKIP LOCKED`. It marks escalation, writes history, and inserts recipient notifications in one transaction. Unique keys and the escalated flag prevent duplicate effects. Every invocation can legitimately process the next batch; idempotence is checked per ticket, not by assuming the global notification count stays unchanged while work remains.

`SlaPolicyStore` caches only four policy records in Redis for five minutes. A committed policy change publishes an application event and evicts the relevant key after commit. Database-authoritative permissions and account activation are deliberately not cached.

## Synthetic data

`DemoDataInitializer` takes a PostgreSQL transaction-scoped advisory lock and seeds only when departments are empty. `demo-data.sql` uses deterministic generated records and reserved `.test` domains. Password hashes are initialized from a cryptographically random unusable password. Optional administrator credentials come from environment variables. Repeat startup does not overwrite accounts or duplicate seed rows.

## Explicit trade-offs

Holiday dates and article tags use bounded comma-separated attributes rather than separate join tables. These are small configuration/display values; moving to reusable holiday calendars and tag entities is a reasonable extension. Audit resource IDs are polymorphic historical references rather than foreign keys to every domain. A stronger immutable/WORM audit sink is outside the single-database portfolio scope.
