# A seven-minute ResolveOps walkthrough

This is a rehearsal guide grounded in the current implementation. It describes an **AI-assisted portfolio project**. Replace the final ownership paragraph only with work you have personally completed and can demonstrate. Do not present this text as employment history or production operation.

## 0:00–1:00 — Problem and demonstration

“ResolveOps is an IT service management application built with React, TypeScript, Java, and Spring Boot. The business problem is that support requests, asset ownership, incident decisions, and previous fixes often end up in separate tools. This project brings those records into a consistent workflow so an employee can request help, a technician can resolve it, and a manager can review the result.

“The welcome page explains the project without registration. I can enter a read-only demonstration with synthetic data. Each visitor gets an independent Redis session, while the business dataset is shared and read-only. That is a deliberate scope choice: this is a single-organization application, not a multitenant SaaS with private writable visitor workspaces.”

Open [LoginPage](../../frontend/src/features/authentication/LoginPage.tsx), [PortfolioIntroduction](../../frontend/src/features/about/PortfolioIntroduction.tsx), and [AuthenticationController](../../backend/src/main/java/com/masterblastermedia/resolveops/authentication/AuthenticationController.java). Demonstrate the dashboard and one ticket. Do not share the local administrator password.

## 1:00–2:15 — From a React form to an HTTP request

“I will trace creating a support ticket rather than just listing technologies. The ticket form uses React Hook Form for form state and Zod for immediate validation. It asks for a title, description, category, and priority. Those browser checks help the user, but they do not establish trust.

“The mutation calls our shared API client. It sends same-origin credentials and attaches the server-issued CSRF token for a mutation. Session credentials stay in an HttpOnly cookie rather than browser local storage. Nginx serves the compiled application and proxies `/api` to the Java container, so the browser communicates with one origin.

“The client deliberately waits for the server's result. It does not optimistically mark a ticket as resolved or automatically replay a failed write. Authorization, validation, and version conflicts may reject that request.”

Follow [TicketForm](../../frontend/src/features/tickets/TicketForm.tsx) → [api.ts](../../frontend/src/services/api.ts) → [Nginx configuration](../../infrastructure/nginx/default.conf). Point to `mutationFn`, not a hypothetical fetch function.

## 2:15–3:15 — Security and controller boundary

“The request enters Spring's filter chain before reaching the controller. Security configuration establishes session and CSRF behavior; the request filter generates correlation IDs and disables response caching. Nginx bounds request size and rate. Authentication identifies an account, while service-level authorization decides whether that account may perform this particular operation.

“TicketController accepts a specific request record with Bean Validation. It does not bind a database entity. TicketService obtains the requester from CurrentUser, which checks the account's current state and session version. A caller cannot select another requester simply by adding a JSON field. Employees are also constrained to their own records when reading and updating tickets.

“The demo role has server-side restrictions. Hiding the create button alone would not protect an API. Our integration and browser tests also make direct unauthorized requests.”

Read [SecurityConfiguration](../../backend/src/main/java/com/masterblastermedia/resolveops/security/SecurityConfiguration.java), [RequestSecurityFilter](../../backend/src/main/java/com/masterblastermedia/resolveops/security/RequestSecurityFilter.java), [CurrentUser](../../backend/src/main/java/com/masterblastermedia/resolveops/security/CurrentUser.java), [TicketController](../../backend/src/main/java/com/masterblastermedia/resolveops/ticket/TicketController.java), and [TicketDtos](../../backend/src/main/java/com/masterblastermedia/resolveops/ticket/TicketDtos.java).

## 3:15–4:30 — Business rules and transaction

“TicketService is the business boundary. On creation it derives ownership, calculates service deadlines from the priority policy and business calendar, persists the ticket, and records the associated audit and notification effects. On updates it checks permitted transitions and the expected version. Resolving a ticket requires a resolution explanation; reopening has a bounded time window.

“The transaction wraps participating PostgreSQL writes so the business record and its history commit together. Spring Data implements TicketRepository; the ticket entity has an optimistic version. Explicit JDBC is used for projections and other bounded operations. Both approaches use the same datasource and transaction manager. We do not send an external email inside the transaction; external delivery is not implemented.

“A version conflict produces a 409. That is different from a malformed request or an authorization rejection. It tells the editor that another writer changed the record and that a deliberate refresh and reconciliation is required.”

Trace [TicketService](../../backend/src/main/java/com/masterblastermedia/resolveops/ticket/TicketService.java), [TicketRepository](../../backend/src/main/java/com/masterblastermedia/resolveops/ticket/TicketRepository.java), [TicketWorkflow](../../backend/src/main/java/com/masterblastermedia/resolveops/ticket/TicketWorkflow.java), [SlaCalendar](../../backend/src/main/java/com/masterblastermedia/resolveops/ticket/SlaCalendar.java), and [AuditService](../../backend/src/main/java/com/masterblastermedia/resolveops/audit/AuditService.java).

## 4:30–5:15 — Response, failure, and cache refresh

“After a successful transaction, the controller returns an explicit response DTO. The React mutation invalidates ticket lists, this ticket's detail, and dashboard queries, then opens the saved record. Server state stays in TanStack Query; dialog state stays in the component and filters belong in the URL.

“ApiExceptionHandler translates known failures into structured Problem Details. Validation feedback remains visible without discarding form input. A session-expiry signal clears private cached records and returns the user to sign-in. A normal permission failure is distinguished from expiry, and a mutation is never automatically replayed during that check.”

Open [ApiExceptionHandler](../../backend/src/main/java/com/masterblastermedia/resolveops/shared/ApiExceptionHandler.java), the `onSuccess` block in [TicketForm](../../frontend/src/features/tickets/TicketForm.tsx), and the expiry listener in [App](../../frontend/src/app/App.tsx).

## 5:15–6:15 — Test and deployment evidence

“PlatformIT starts actual PostgreSQL and Redis containers and sends HTTP requests through the running Spring application. It checks authorization, rollback, migration behavior, two concurrent writes, expired sessions, and reporting against database queries. Unit tests isolate workflow/calendar decisions. Browser tests exercise selected full workflows through Nginx on Chromium, Firefox, and WebKit, with additional Chromium responsive and accessibility checks.

“Docker Compose starts data services before the backend is considered healthy, then starts the frontend. Java and Nginx run without root. The backend resolves `postgres` and `redis` over a private Compose network; neither database exposes a host port. Business data persists in PostgreSQL's volume. Redis is intentionally ephemeral, so a restart ends sessions without removing tickets.

“The current release report separates local executed checks from remote CI that has not yet run. Performance measurements use a small synthetic dataset and bounded local requests. They are evidence for a demonstration environment, not proof of enterprise-scale capacity.”

Show [PlatformIT](../../backend/src/test/java/com/masterblastermedia/resolveops/PlatformIT.java), [browser workflows](../../frontend/tests/e2e/platform.spec.ts), [Compose](../../compose.yaml), and [final review](../qa/FINAL_RELEASE_REVIEW.md). Explain a negative assertion and the observed behavior, not only the green test count.

## 6:15–7:15 — Trade-offs and honest ownership

“I chose to study a modular monolith because these business domains benefit from consistent local transactions and an easy demonstration deployment. There is no demonstrated need for microservices here. The main limitations are one organization, text-only knowledge articles, bounded exports, administrator-mediated recovery, and no SSO or attachment pipeline. The production database identity still needs separation from schema ownership.

“The baseline and review were AI-assisted. I do not claim that reading generated code is equivalent to independently building or operating it. My independent work is the set of exercise commits I can show and explain. For an exercise I would demonstrate the original behavior, a failing test, the change, and the resulting evidence. My next priorities would be runtime database least privilege, more component tests, and measured bundle improvements.”

If no independent exercises have been completed, say so. Use [live coding exercises](LIVE_CODING_EXERCISES.md) to build that evidence. Do not invent contributions, customers, uptime, or professional experience.
