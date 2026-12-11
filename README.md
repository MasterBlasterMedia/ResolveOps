# ResolveOps — Enterprise IT Service Management Platform

**React | TypeScript | Java | Spring Boot | PostgreSQL | Redis | Docker**

[![Verify ResolveOps](https://github.com/MasterBlasterMedia/ResolveOps/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/MasterBlasterMedia/ResolveOps/actions/workflows/ci.yml)

![ResolveOps wordmark](docs/brand/wordmark.svg)

**A working enterprise service desk, with the engineering behind it open for inspection.**

ResolveOps connects support tickets, incident response, IT assets, service-level commitments, and internal knowledge in one responsive workspace. It is an AI-assisted full-stack portfolio project for **MasterBlasterMedia**, built to be run, tested, and studied.

**[Explore Local Demo →](http://localhost:8080)** · [Architecture](docs/architecture/DECISIONS.md) · [Release review](docs/qa/FINAL_RELEASE_REVIEW.md) · [Seven-minute walkthrough](docs/interview-preparation/PROJECT_WALKTHROUGH.md)

The demo link points to your locally running application. Select **Explore Live Demo** on its welcome screen; no account is required. Source is public at [MasterBlasterMedia/ResolveOps](https://github.com/MasterBlasterMedia/ResolveOps). Public demo hosting has not been deployed.

![ResolveOps operations overview](docs/screenshots/dashboard.png)

## Why this exists

Service teams lose time when requests, incident decisions, asset ownership, and previous fixes live in disconnected tools. ResolveOps gives employees a place to request help and gives technicians a traceable workflow for resolving it. Managers can inspect workload and service commitments using metrics computed from the database.

## Verified release candidate

Target: **v1.0.0**, local candidate **v1.0.0-rc.1**. Source publication was approved and completed on December 10, 2026. Follow [GitHub Actions](https://github.com/MasterBlasterMedia/ResolveOps/actions/workflows/ci.yml) for remote verification; public hosting and registry publication remain separate release gates.

| Executed local check | Result |
|---|---|
| Backend | 100 passing tests: 67 unit/MVC + 33 real HTTP integration tests |
| Backend coverage | 93.51% lines, 1,152 / 1,232; enforced minimum 80% |
| Frontend | 25 passing tests; strict types and lint pass |
| Frontend unit coverage | 58.60% lines, 126 / 215 instrumented/imported lines; not whole-app coverage |
| Browser | 14 passing scenarios: 8 Chromium, 3 Firefox, 3 WebKit |
| Accessibility | Zero axe violations in checked views; seven responsive widths; manual screen-reader audit outstanding |
| Security scans | Zero detected HIGH/CRITICAL findings across four runtime images; npm audit zero vulnerabilities |
| Recovery | Empty-volume initialization, database outage/recovery, restart persistence, Windows and Linux-script restore verified |

The [final review](docs/qa/FINAL_RELEASE_REVIEW.md), [performance assessment](docs/qa/PERFORMANCE_ASSESSMENT.md), and [security assessment](docs/security/RELEASE_ASSESSMENT.md) explain scope and remaining risks. The same test counts, clean Linux builds, backup/restore, and security checks also passed in [GitHub Actions](https://github.com/MasterBlasterMedia/ResolveOps/actions/runs/48681082862). Coverage and performance figures retain the scope recorded in the reports; passing tests do not imply exhaustive correctness.

## Run it

Requirements: Docker Engine/Desktop with Compose, about 4 GB of available memory, and an internet connection for the first build. Git, Java, Node, and Maven are not required for the container quick start.

```sh
git clone https://github.com/MasterBlasterMedia/ResolveOps.git
cd ResolveOps
docker compose up --build -d
```

For an existing local checkout, run the final command in the project directory.

Open **http://localhost:8080** after the containers become healthy (`docker compose ps`). Initial dependency downloads can take several minutes. Local database credentials are generated into a Docker volume; no default password is committed. PostgreSQL and Redis have no host ports.

| Endpoint | Purpose |
|---|---|
| http://localhost:8080 | Application and read-only demo |
| http://localhost:8080/swagger-ui/index.html | Interactive API reference; mutations still require login and CSRF |
| http://localhost:8080/v3/api-docs | Generated OpenAPI schema |
| `docker compose exec backend wget -q -O - http://localhost:8081/actuator/health` | Internal health check; Actuator is blocked at Nginx |

To test write workflows, copy `.env.example` to `.env`, set `ADMIN_PASSWORD` to a unique 14–72 character value, and recreate the backend. `ADMIN_EMAIL` defaults to `admin@resolveops.test`. The account is inserted only once; changing the environment later does not reset its password. Never publish this file or share administrator credentials. New employee accounts use administrator-mediated, single-use password recovery tokens.

```sh
docker compose up -d --force-recreate backend
docker compose logs -f backend
docker compose down
```

Stopping containers preserves the database volume. [Deployment and recovery guide](docs/deployment/OPERATIONS.md).

## What you can do

| Area | Implemented behavior |
|---|---|
| Tickets | Create, edit, prioritize, assign, filter, paginate, comment, add private notes, escalate, resolve, close, reopen within 14 days, inspect history, export CSV |
| Incidents | Own and classify incidents, move through response stages, link tickets, escalate, record resolution, root cause, and review |
| Assets | Track seven asset types, employee/department ownership, warranty dates, maintenance notes, reassignment, retirement, history, CSV |
| Knowledge | Search, draft, edit, publish, read preserved versions, attribute authors; ticket linking is available through the API; content renders as safe plain text |
| SLAs | Priority policies, response/resolution targets, work schedules, IANA time zones, holidays, countdowns, scheduled idempotent escalation |
| People | Manage employees, roles, activation, departments, managers, and support-team names without deleting historical records |
| Analytics | SQL-backed dashboard, UTC date-range reports, department/priority/workload breakdowns, incident and asset summaries |
| Notifications | Recipient-scoped inbox for assignments, updates, comments, escalations, and warranty reminders; 30-second polling |
| Security | Redis sessions, CSRF, BCrypt, role and resource checks, rate limits, version conflicts, audit events, restrictive headers |

The deterministic seed creates 100 employees, 10 departments, 500 tickets, 200 assets, 50 incidents, and 30 articles, plus a demo identity and optional local administrator. All identities use reserved synthetic domains. Seed initialization is transactional and guarded against repeat insertion.

## Stack and architecture

| Layer | Technologies |
|---|---|
| Frontend | React 19, strict TypeScript, Vite 8, Material UI 9, SCSS modules, React Router, TanStack Query, React Hook Form, Zod, Recharts |
| Backend | Java 21, Spring Boot 4.2.0, Spring Security, JPA/Hibernate, JDBC projections, Bean Validation, Actuator, springdoc 3.2.1 |
| Persistence | PostgreSQL 18, Redis 8, Flyway migrations, optimistic locking |
| Validation | JUnit 5, Mockito, PostgreSQL/Redis Testcontainers, Vitest, Testing Library, Playwright, axe-core, JaCoCo |
| Delivery | Docker Compose, non-root Java/Nginx containers, GitHub Actions, release-gated GHCR workflow |

Exact npm dependencies are locked. Maven dependencies inherit Boot's pinned BOM, with explicit versions for additions. Container images and CI actions are digest/SHA pinned. See [compatibility decisions](docs/architecture/DECISIONS.md), including the JUnit 5 integration harness.

```mermaid
flowchart LR
  B[Browser · React] -->|Same origin · session cookie + CSRF| N[Nginx :8080]
  N --> A[Spring Boot modular monolith :8081]
  A --> P[(PostgreSQL · authoritative records)]
  A --> R[(Redis · sessions, limits, SLA cache)]
  A --> S[Scheduled SLA / warranty evaluation]
  S --> P
```

```mermaid
erDiagram
  DEPARTMENTS ||--o{ USERS : contains
  USERS ||--o{ TICKETS : requests
  USERS ||--o{ ASSETS : assigned
  SLA_POLICIES ||--o{ TICKETS : governs
  INCIDENTS ||--o{ TICKETS : relates
  ASSETS ||--o{ TICKETS : concerns
  TICKETS ||--o{ TICKET_COMMENTS : contains
  KNOWLEDGE_ARTICLES ||--o{ ARTICLE_VERSIONS : preserves
  KNOWLEDGE_ARTICLES ||--o{ TICKET_ARTICLES : links
  TICKETS ||--o{ TICKET_ARTICLES : references
  USERS ||--o{ NOTIFICATIONS : receives
  USERS ||--o{ AUDIT_EVENTS : performs
```

[Full data dictionary](docs/architecture/DATABASE.md) · [API behavior](docs/development/API.md) · [Permissions matrix and threat model](docs/security/THREAT_MODEL.md)

## Verify it

Local development tools: Java 21+, Node 24.15+, Docker. Maven Wrapper is included.

```sh
cd backend
./mvnw clean verify
cd ../frontend
npm ci
npm run typecheck
npm run lint
npm test
npm run build
npx playwright install chromium firefox webkit
npm run e2e
```

On Windows use `backend\mvnw.cmd` or `scripts/test.ps1`. Backend integration tests create isolated containers. Browser tests require the Compose application and a private `ADMIN_PASSWORD` in `.env` or the process environment. They intentionally create synthetic records. JaCoCo enforces at least 80% overall backend line coverage. The [engineering report](docs/qa/ENGINEERING_REPORT.md) records actual executed results and limitations; configured CI is not represented as a completed GitHub run.

CI compiles and tests Java, validates Flyway on a new database, checks frontend types/lint/tests, runs all three browser engines and accessibility checks, builds images, scans dependencies/containers/secrets, and verifies backup restoration. Only a `v*` tag with all checks passing can reach the protected `release` environment and publish GHCR images. The release environment requires owner approval with administrator bypass disabled. Container distribution remains gated by the license review.

## Screenshots

These are real browser captures of the running application.

![Dark dashboard](docs/screenshots/dashboard-dark.png)

![Ticket queue](docs/screenshots/tickets.png)

<details><summary>Mobile navigation and ticket queue</summary>

![Mobile ticket queue](docs/screenshots/mobile.png)

</details>

## Security and operating boundaries

- Demo access is server-enforced read-only. Visitors receive independent expiring sessions. No shared writable visitor workspace is offered.
- Employees access their own tickets and assigned assets. Staff-only notes and draft articles are filtered before leaving the backend.
- HTTPS termination, trusted proxy configuration, secret management, monitoring, and backup retention remain operator responsibilities. Production Compose requires secure cookies and explicit secrets.
- External email is disabled. Password recovery requires administrator identity verification and private token delivery. This is not a self-service email recovery system.
- Knowledge content is intentionally plain text; HTML is never inserted into the DOM.
- This is a tested portfolio application, not an assertion of production certification or WCAG compliance.

## Learning and roadmap

Start with the [project walkthrough](docs/interview-preparation/PROJECT_OVERVIEW.md), then study [60 interview questions](docs/interview-preparation/INTERVIEW_QUESTIONS_AND_ANSWERS.md) and complete the [hands-on exercises](docs/interview-preparation/HANDS_ON_EXERCISES.md). The exercise log starts blank; AI-generated implementation is not personal experience.

Known scope limits: one organization per deployment, bounded CSV exports (100 tickets/assets), simple weekday business schedules, polling rather than push notifications, text-only articles, support teams represented as department attributes, no email provider, no attachments, and no enterprise SSO. See the report for detailed release gates.

Future work: OIDC/SSO, attachment scanning, normalized support-team membership, asynchronous large exports, rich-text sanitization with a strict allowlist, sustained production-like load tests, database least-privilege migration/runtime identities, and production observability. The [roadmap](docs/development/ROADMAP.md) separates proposals from completed behavior.

Original source is MIT licensed; dependencies retain their own terms. See [license inventories and distribution considerations](docs/deployment/LICENSING.md), [CONTRIBUTING.md](CONTRIBUTING.md), [SECURITY.md](SECURITY.md), and [CHANGELOG.md](CHANGELOG.md).

Practice with [15 live coding exercises](docs/interview-preparation/LIVE_CODING_EXERCISES.md) and separate solution notes. Public deployment choices and current cost assumptions are in the [hosting comparison](docs/deployment/HOSTING_COMPARISON.md). No infrastructure purchase or private-network exposure is part of this local candidate.
