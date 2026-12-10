# Architecture decisions

## 001 — Modular monolith
One deployable Java service owns PostgreSQL transactions across tickets, incidents, assets and audit history. Packages follow business domains. React is served with an Nginx reverse proxy on the same origin. This avoids distributed transactions and makes the portfolio practical to run locally.

## 002 — Sessions and CSRF
Use Spring Security, Redis-backed sessions, HttpOnly SameSite cookies and synchronizer CSRF tokens. Browser local storage never holds authentication credentials. Production requires HTTPS and Secure cookies. Session revocation and account deactivation are enforced on the server.

## 003 — Persistence
JPA models ticket and user aggregates; JDBC projections serve explicit reporting and cross-domain reads. All schema changes use Flyway. Commands use transactions and expected-version checks. No entity is returned directly by a controller. Indexed, bounded queries avoid lazy-loading N+1 behavior.

## 004 — Read-only public demo
The demo signs into a fixed, least-privilege synthetic viewer. Every domain mutation is denied server-side. Personal notification state is also immutable in demo mode. There is no writable shared visitor workspace, so no visitor can corrupt another visitor's demonstration.

## 005 — Notifications
Use bounded polling every 30 seconds. For a single-service portfolio this avoids connection fanout and reconnect complexity. Every query is scoped to the authenticated recipient. A future SSE implementation must preserve that scope.

## Dependency verification (2026-12-10)
Official Spring documentation lists Boot 4.2.0 with Java 17–27 support; Java 21 is the compilation/runtime target. springdoc 3.2.1 supports Boot 4. Node 24 satisfies Vite 8. React 19 is supported by MUI and TanStack Query 5. Exact frontend versions and transitive versions are recorded in package-lock.json; Maven uses Boot's pinned BOM.

Sources: https://spring.io/projects/spring-boot/ ; https://docs.spring.io/spring-boot/system-requirements.html ; https://springdoc.org/ ; https://vite.dev/guide/ ; https://mui.com/material-ui/getting-started/installation/ ; https://tanstack.com/query/latest/docs/framework/react/installation

## 006 — JUnit 5 compatibility with Spring 7
Spring 7's SpringExtension explicitly requires JUnit Jupiter 6 or newer. To preserve the requested JUnit 5 while using current Boot 4.2, `PlatformIT` starts the real Spring HTTP application explicitly in JUnit lifecycle methods. Testcontainers supplies PostgreSQL and Redis. No security filters or database features are bypassed. Official compatibility source: https://docs.spring.io/spring/reference/7.0/testing/testcontext-framework/support-classes.html

## 007 — Cache policy data, never authorization
Four SLA policy records are cached in Redis for five minutes. A policy update publishes a domain event; an after-commit listener evicts its cache entry. Account activation, roles and session versions are checked against the database on every operation so access revocation is immediate.

## 008 — Minimal patched runtime images
Image digests pin the base, but vulnerability scans can identify outdated OS packages inside that base. Runtime security fixes are explicitly versioned in Dockerfiles. The frontend uses a minimal Alpine/Nginx installation without unused dynamic modules. Builds fail if a required pinned package becomes unavailable; updates require review and rescanning.
