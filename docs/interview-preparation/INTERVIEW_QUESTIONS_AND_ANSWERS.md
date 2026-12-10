# 60 interview questions grounded in ResolveOps

Use these answers as study notes. Run the cited code, change it, and explain it in your own words. These are descriptions of an AI-assisted implementation, not claims of personal production experience.

## React and TypeScript

1. **Why use React for this application?** The workspace contains repeated interactive patterns—tables, forms, dialogs, filters, and navigation. React lets those patterns compose around explicit state and properties. ResolveOps organizes components by business feature and shares only genuinely common behavior such as `DataTable` and feedback states. [Code/evidence](../../frontend/src/app/App.tsx).

2. **What is the difference between client state and server state?** An open dialog or selected theme belongs to the client. A ticket, report, or employee list belongs to the server and can change independently. ResolveOps uses component state for the former and TanStack Query for the latter, including loading, errors, caching, and invalidation. [Code/evidence](../../frontend/src/features/resources/ResourcePage.tsx).

3. **Why does the project not use Redux?** There is no demonstrated need for another global state store. Query handles remote state, Router handles location, and local hooks handle small interface state. Redux would become justified if complex cross-feature client state appeared and simpler composition became difficult to maintain. [Code/evidence](../../frontend/src/main.tsx).

4. **What makes a good query key?** It includes every input that changes the requested data. Ticket keys include filters and page; ticket-detail keys include the ID. Reusing a key for different inputs can return stale or unrelated results. See `TicketListPage` and `TicketDetailPage`. [Code/evidence](../../frontend/src/features/tickets/TicketListPage.tsx).

5. **How do mutations update the interface?** After a successful save, the application invalidates the affected list, detail, and dashboard queries. The server remains authoritative. ResolveOps does not optimistically pretend a workflow transition succeeded because authorization or concurrent edits may reject it. [Code/evidence](../../frontend/src/features/tickets/TicketForm.tsx).

6. **Why validate with Zod if Java already validates?** Client validation gives immediate, accessible feedback and avoids unnecessary requests. It cannot protect the service because callers can bypass the UI. Bean Validation and domain rules remain mandatory on the backend. TicketForm demonstrates both layers with different responsibilities. [Code/evidence](../../frontend/src/features/tickets/TicketForm.tsx).

7. **What does TypeScript strict mode catch?** It exposes implicit `any`, uncertain null values, and incompatible properties at build time. It does not validate runtime JSON by itself. ResolveOps has strong ticket/session interfaces, while map-based resource projections are a documented area for stronger response contracts. [Code/evidence](../../frontend/src/types/domain.ts).

8. **How are protected routes implemented?** App first resolves `/auth/me`. A valid session receives the authenticated shell; otherwise the user sees sign-in/demo entry. Pages and navigation also reflect permissions. These checks improve usability, but backend services independently authorize every resource operation. [Code/evidence](../../frontend/src/app/App.tsx).

9. **Why lazy-load routes?** Users do not need every administrative page and chart library immediately. Dynamic imports split feature code so it loads when visited. The dashboard remains substantial because of Recharts, and the initial bundle still merits measurement and further optimization. [Code/evidence](../../frontend/src/app/App.tsx).

10. **How do you prevent XSS in knowledge articles?** Articles are displayed as React text, so HTML-like input is escaped rather than executed. The application does not use `dangerouslySetInnerHTML`. Rich HTML would require a separate, maintained sanitizer and allowed-content policy; a text-only design is an intentional security/usability trade-off. [Code/evidence](../../frontend/src/features/knowledge/KnowledgePage.tsx).

## Java

11. **Why use records for DTOs?** Records concisely express immutable values with generated accessors, equality, and constructors. `TicketDtos` uses them to define exactly which fields a request accepts and a response exposes. The mutable persistence entity has different requirements and remains a class. [Code/evidence](../../backend/src/main/java/com/masterblastermedia/resolveops/ticket/TicketDtos.java).

12. **Why persist enums as strings rather than ordinals?** String values preserve meaning if enum constants are reordered. Persisting ordinal 2 can silently change its meaning after code changes. Database check constraints and Java enums jointly restrict valid ticket states and priorities. [Code/evidence](../../backend/src/main/java/com/masterblastermedia/resolveops/ticket/Ticket.java).

13. **Where are interfaces useful here?** `TicketRepository` defines capabilities implemented by Spring Data. Interfaces also help when there are multiple real implementations or a useful boundary. An interface for every one-implementation service would add navigation cost without necessarily improving design. [Code/evidence](../../backend/src/main/java/com/masterblastermedia/resolveops/ticket/TicketRepository.java).

14. **How does constructor injection improve testability?** A class declares its required collaborators directly. Unit tests can provide mocks without reflection-based field injection or a full application context. `TicketServiceTest` verifies that rejected actions never reach persistence or notification side effects. [Code/evidence](../../backend/src/main/java/com/masterblastermedia/resolveops/ticket/TicketService.java).

15. **When should a Stream be avoided?** A Stream is useful for transforming a bounded collection, such as mapping a page to DTOs. It is inappropriate to fetch an entire large table merely to group or count it. ResolveOps uses SQL aggregation for reports and Streams for local transformations. [Code/evidence](../../backend/src/main/java/com/masterblastermedia/resolveops/reporting/ReportingService.java).

16. **What is the difference between Instant and LocalDate?** Instant identifies a point on the UTC timeline. LocalDate identifies a calendar date without a time zone. Tickets store instants; purchases and holidays use dates. SLA calculations combine an instant with an IANA zone and a work calendar. [Code/evidence](../../backend/src/main/java/com/masterblastermedia/resolveops/ticket/SlaCalendar.java).

17. **Are Spring service objects thread-safe automatically?** No. They are normally singleton beans used by concurrent requests. ResolveOps services hold dependencies and immutable configuration rather than mutable request-specific fields. Database locks, version checks, and transactions protect shared business data. [Code/evidence](../../backend/src/main/java/com/masterblastermedia/resolveops/ticket/TicketService.java).

18. **Why use Objects.equals for identifiers?** Nullable assignee IDs may legitimately be absent. `Objects.equals` handles null and compares values safely. Reference equality is not suitable for boxed numeric identifiers. Enum identity, in contrast, can correctly use `==`. [Code/evidence](../../backend/src/main/java/com/masterblastermedia/resolveops/ticket/TicketService.java).

## Spring and transaction management

19. **What does Spring Boot auto-configuration do?** It supplies conditional configuration based on the classpath and properties. A starter brings together dependencies and their Boot integration. A development check caught that adding only the low-level Spring Session library did not enable Redis session auto-configuration; the proper Boot starter fixed it. [Code/evidence](../../backend/src/main/java/com/masterblastermedia/resolveops/ResolveOpsApplication.java).

20. **How does a request reach a service?** Nginx proxies the request to the servlet server, Spring Security evaluates it, DispatcherServlet selects the controller, validation checks the DTO, and the controller invokes a domain service. Persistence work occurs inside the service’s transaction, then a response DTO is serialized. [Code/evidence](../../backend/src/main/java/com/masterblastermedia/resolveops/ticket/TicketController.java).

21. **What does @Transactional guarantee?** It makes participating database operations commit or roll back together under the configured transaction manager and isolation level. A ticket update, audit insert, and notification insert share one transaction. It does not magically make an external email delivery atomic with the database. [Code/evidence](../../backend/src/main/java/com/masterblastermedia/resolveops/ticket/TicketService.java).

22. **Why can self-invocation break transactional expectations?** Spring normally applies transactions through a proxy. Calling another method directly on the same object bypasses that proxy. ResolveOps places important boundaries on externally invoked public service methods rather than relying on internal annotation calls. [Code/evidence](../../backend/src/main/java/com/masterblastermedia/resolveops/ticket/SlaMonitor.java).

23. **Why mix JPA and JDBC?** JPA handles aggregate persistence and optimistic versions well. Explicit SQL is concise for reporting and joined projections. Both use the same datasource and Spring transaction manager. The trade-off is maintaining two styles consistently and testing that related writes roll back together. [Code/evidence](../../backend/src/main/java/com/masterblastermedia/resolveops/incident/IncidentService.java).

24. **Why disable Open Session in View?** Keeping persistence open during response rendering can hide lazy queries and N+1 behavior in controllers or serializers. ResolveOps completes database work in the service layer and returns explicit DTOs/projections. That makes query behavior easier to reason about. [Code/evidence](../../backend/src/main/java/com/masterblastermedia/resolveops/ticket/TicketDtos.java).

25. **How are scheduled tasks made safe to retry?** The SLA worker claims a bounded set of eligible rows with locks, records escalation state, and uses unique notification deduplication keys. Repeated evaluation does not repeat the same ticket’s effects. A later invocation may legitimately process the next batch of different tickets. [Code/evidence](../../backend/src/main/java/com/masterblastermedia/resolveops/ticket/SlaMonitor.java).

26. **Why evict a cache after commit?** Evicting before a transaction finishes can let another request repopulate the cache from old database state. ResolveOps publishes a policy-change event and handles it after commit. A five-minute TTL also bounds stale cache lifetime if operational failures occur. [Code/evidence](../../backend/src/main/java/com/masterblastermedia/resolveops/ticket/SlaPolicyStore.java).

## Security

27. **Why use sessions instead of local-storage JWTs?** This is a same-origin browser application. Server sessions support straightforward revocation and HttpOnly cookies keep credentials out of ordinary JavaScript access. JWTs can fit other client architectures, but storing a bearer token in local storage would add avoidable XSS exposure here. [Code/evidence](../../backend/src/main/java/com/masterblastermedia/resolveops/security/SecurityConfiguration.java).

28. **What is CSRF and why does SameSite not replace protection?** CSRF exploits the browser’s automatic credential attachment to cause unwanted authenticated actions. SameSite reduces some cross-site requests but is not the entire defense. ResolveOps requires a synchronizer token for mutations, including login, and refreshes it after authentication. [Code/evidence](../../frontend/src/services/api.ts).

29. **How is session fixation prevented?** Successful login invalidates the previous session and creates a new one before storing the authenticated context. An attacker-controlled pre-login session identifier therefore does not become the authenticated session. Tests also verify independent visitor sessions and logout behavior. [Code/evidence](../../backend/src/main/java/com/masterblastermedia/resolveops/authentication/AuthenticationController.java).

30. **How does authorization differ from authentication?** Authentication establishes identity. Authorization checks a permitted action and resource scope. An authenticated employee is still forbidden from modifying an asset or reading another employee’s ticket. `CurrentUser` role checks and service ownership predicates implement both levels. [Code/evidence](../../backend/src/main/java/com/masterblastermedia/resolveops/security/CurrentUser.java).

31. **What is IDOR and how is it tested?** Insecure direct object reference occurs when changing a URL ID exposes another user’s record without a resource check. PlatformIT creates a ticket as one employee and reads it as another, expecting 404. The same principle applies to assets and notification ownership. [Code/evidence](../../backend/src/main/java/com/masterblastermedia/resolveops/ticket/TicketService.java).

32. **Why hash passwords with BCrypt but reset tokens with SHA-256?** Human passwords have limited entropy, so a deliberately expensive password hash slows guessing. Reset tokens are generated from 256 random bits; a fast digest safely avoids storing the bearer secret itself. Tokens also expire and are consumed once atomically. [Code/evidence](../../backend/src/main/java/com/masterblastermedia/resolveops/authentication/AuthenticationController.java).

33. **How are existing sessions revoked after an account change?** The session stores the account version at login. Protected operations reload the active account and compare versions. Password and role changes increment the version; deactivation is also checked directly. Old sessions may remain in Redis until expiration but cannot access protected services. [Code/evidence](../../backend/src/main/java/com/masterblastermedia/resolveops/security/CurrentUser.java).

34. **What prevents mass assignment?** Controllers accept specific request records instead of binding entity fields. Ticket creation derives requester and department from the authenticated account, and unknown JSON properties fail deserialization. A caller cannot add `requesterId` or `role` to a payload and silently change protected fields. [Code/evidence](../../backend/src/main/java/com/masterblastermedia/resolveops/ticket/TicketDtos.java).

35. **How is rate limiting shared across application instances?** Redis holds counters updated with an atomic Lua script that also sets expiry. This avoids independent in-memory limits on each instance. Compose now trusts only its private Nginx boundary, which overwrites forwarded identities; an outer TLS proxy still requires explicit configuration. [Code/evidence](../../backend/src/main/java/com/masterblastermedia/resolveops/security/RateLimiter.java).

36. **What remains outside the security controls?** Production needs TLS termination, managed secrets, monitoring, backup retention, and stronger operational access policies. There is no MFA/SSO, attachment scanning, or tamper-proof external audit sink. The threat model names these limitations instead of claiming comprehensive production certification. [Code/evidence](../../backend/src/main/java/com/masterblastermedia/resolveops/security/SecurityConfiguration.java).

## SQL and database engineering

37. **Why use Flyway instead of Hibernate schema updates?** Versioned migrations are reviewable, ordered, and checksum-validated. They support deliberate data transformations and deployment history. Hibernate validates that mappings match the schema but does not modify production tables automatically. [Code/evidence](../../backend/src/main/resources/db/migration).

38. **Which constraints belong in the database?** Primary and foreign keys, unique asset tags/emails, permitted status values, assignment consistency, and resolution-state consistency should survive every application path. Application validation gives better feedback, while database constraints provide the final integrity boundary. [Code/evidence](../../backend/src/main/resources/db/migration).

39. **How does optimistic locking prevent lost updates?** A record has a version. The update succeeds only if the stored version matches the client’s expected version, then increments it. Two editors starting from the same version cannot both overwrite each other successfully. The stale writer receives 409 and must refresh. [Code/evidence](../../backend/src/main/java/com/masterblastermedia/resolveops/ticket/Ticket.java).

40. **When would you use pessimistic locking instead?** When work must be claimed before acting, such as scheduled escalation, a row lock can coordinate workers. `FOR UPDATE SKIP LOCKED` lets another worker process different rows. Long-held locks would hurt concurrency, so the worker uses small transactions and bounded batches. [Code/evidence](../../backend/src/main/java/com/masterblastermedia/resolveops/ticket/SlaMonitor.java).

41. **What is an N+1 query problem?** One query loads a list, then each row triggers another query for related data. ResolveOps avoids automatic relationship traversal in ticket DTO mapping and uses joined projections for labels. Query logs and realistic integration tests are needed to detect regressions. [Code/evidence](../../backend/src/main/java/com/masterblastermedia/resolveops/asset/AssetService.java).

42. **How would you choose an index?** Start with a slow, important query, inspect its filtering/ordering and execution plan, then measure a candidate index. The requester/creation index matches employee ticket lists; the partial deadline index matches unresolved SLA work. Indexes increase write cost and should not be added indiscriminately. [Code/evidence](../../backend/src/main/resources/db/migration).

43. **Why aggregate reports in PostgreSQL?** The database can filter, group, count, and average near indexed data, returning only the result. Loading thousands of entities into Java or React wastes memory and transfer and complicates authorization. ReportingService embeds employee scope in the query predicate. [Code/evidence](../../backend/src/main/java/com/masterblastermedia/resolveops/reporting/ReportingService.java).

44. **What did the seed timestamp bug teach?** PostgreSQL `LEAST` ignores null operands, so using it to clamp a nullable resolution timestamp can turn an unresolved record into a resolved-looking metric. The fix preserves null explicitly and adds a database constraint relating status to resolution time. Tests should assert domain invariants, not merely row counts. [Code/evidence](../../backend/src/main/resources/db/migration).

## REST APIs

45. **Why return 409 for a stale version?** The request may be structurally valid but conflicts with the current resource state. A 409 tells the client to refresh and reconcile rather than presenting it as a malformed form. Invalid workflow transitions also use conflict semantics. [Code/evidence](../../backend/src/main/java/com/masterblastermedia/resolveops/shared/ApiExceptionHandler.java).

46. **Why return 404 for a foreign employee ticket?** It avoids confirming the existence of another employee’s resource while enforcing ownership. Administrative role failures use 403. The choice should be consistent across endpoints and tested so information does not leak through alternative routes. [Code/evidence](../../backend/src/main/java/com/masterblastermedia/resolveops/ticket/TicketService.java).

47. **How do you bound an API’s resource use?** Limit page size, search length, request-body size, report range, export count, and authentication attempts. ResolveOps uses those bounds at several layers. It still needs load testing and operational capacity planning before making production throughput claims. [Code/evidence](../../backend/src/main/java/com/masterblastermedia/resolveops/security/RateLimiter.java).

48. **Why not expose JPA entities directly?** Entity serialization can leak sensitive fields, traverse relationships, trigger lazy queries, and couple the API to persistence changes. Explicit DTOs define a stable contract and writable fields. The project never returns a user entity containing its password hash. [Code/evidence](../../backend/src/main/java/com/masterblastermedia/resolveops/ticket/TicketDtos.java).

49. **What is Problem Details?** RFC 9457 describes a structured HTTP error representation. ResolveOps uses status, title/detail, optional field errors, and a generated correlation ID. It avoids returning raw SQL, stack traces, or secrets to the client. [Code/evidence](../../backend/src/main/java/com/masterblastermedia/resolveops/shared/ApiExceptionHandler.java).

50. **Why can CSV export be a security issue?** Spreadsheet programs may interpret values beginning with `=`, `+`, `-`, or `@` as formulas. ResolveOps quotes cells, escapes quotes, and prefixes formula-like text. Export authorization must also match the corresponding list scope. [Code/evidence](../../backend/src/main/java/com/masterblastermedia/resolveops/shared/Csv.java).

## Testing and delivery

51. **Why use Testcontainers rather than H2?** PostgreSQL-specific constraints, SQL, locking, timestamps, and migrations may behave differently in H2. Testcontainers starts the actual database and Redis versions in disposable environments. The added startup cost buys much more realistic persistence and security evidence. [Code/evidence](../../backend/src/test/java/com/masterblastermedia/resolveops/PlatformIT.java).

52. **How can the project use JUnit 5 with current Spring Boot?** Spring 7’s standard SpringExtension requires JUnit 6. The integration suite keeps JUnit 5 and explicitly starts/stops the Spring application in test lifecycle methods, while Testcontainers supplies real dependencies. This compatibility choice is documented and verified rather than hidden. [Code/evidence](../../backend/src/test/java/com/masterblastermedia/resolveops/PlatformIT.java).

53. **What should be mocked?** Mock a collaborator when the test is about a local decision, such as stopping before persistence after denied authorization. Use real infrastructure when testing transactions, SQL, security filters, or session behavior. Excessive mocking can prove only that mocks were configured to return expected answers. [Code/evidence](../../backend/src/test/java/com/masterblastermedia/resolveops/ticket/TicketServiceTest.java).

54. **Does high coverage mean the application is correct?** No. Coverage shows executed code, not whether assertions are meaningful. ResolveOps combines a line-coverage gate with negative authorization, concurrency, transaction, and workflow assertions. The report separates backend coverage, frontend unit evidence, and browser checks. [Code/evidence](../../backend/pom.xml).

55. **What does the browser suite prove?** It proves selected complete workflows through the deployed React/Nginx/Java/database stack on three browser engines. It covers demo restrictions, login/logout, ticket processing, incident escalation, asset assignment, article publication, responsive navigation, and session independence. It is not exhaustive exploration of every input combination. [Code/evidence](../../frontend/tests/e2e/platform.spec.ts).

56. **Why do Docker multi-stage builds matter?** Build tools and source dependencies stay in the build stage; runtime images contain only necessary artifacts and runtime packages. This reduces size and attack surface. Non-root processes, read-only filesystems, health checks, and package scans add separate layers of protection. [Code/evidence](../../backend/Dockerfile).

57. **How does CI protect a release?** Independent jobs compile/test Java, validate frontend code, exercise the deployed stack, verify restoration, and scan artifacts. The publishing job depends on all of them, runs only for a version tag, and enters a protected release environment. Local workflow configuration is not evidence that GitHub has executed it. [Code/evidence](../../.github/workflows/ci.yml).

## System design and ownership

58. **Why start with a modular monolith?** The business domains need consistent writes, and the deployment must be easy for reviewers to run. A monolith avoids network partitions and distributed transaction complexity. Service extraction should follow a measured need, not a desire to list microservices on a résumé. [Code/evidence](../../backend/src/main/java/com/masterblastermedia/resolveops/ResolveOpsApplication.java).

59. **How would you add reliable external notifications?** Write an outbox event in the same database transaction as the business change. A separate dispatcher retries delivery and records outcomes with idempotency keys. Do not hold a database transaction open while depending on an email provider to respond. [Code/evidence](../../backend/src/main/java/com/masterblastermedia/resolveops/notification/NotificationService.java).

60. **How should you describe your own contribution?** Distinguish the AI-assisted baseline, the capabilities verified by actual tests, and the changes you personally made and understand. Show exercise commits, explain a failure you diagnosed, and discuss trade-offs honestly. The project is a learning and demonstration vehicle, not a substitute for evidence of independent understanding. [Code/evidence](HANDS_ON_EXERCISES.md).

## Source map

- React: [App](../../frontend/src/app/App.tsx), [Shell](../../frontend/src/layouts/Shell.tsx), [TicketForm](../../frontend/src/features/tickets/TicketForm.tsx), [API client](../../frontend/src/services/api.ts).
- Java/security: [TicketService](../../backend/src/main/java/com/masterblastermedia/resolveops/ticket/TicketService.java), [AuthenticationController](../../backend/src/main/java/com/masterblastermedia/resolveops/authentication/AuthenticationController.java), [CurrentUser](../../backend/src/main/java/com/masterblastermedia/resolveops/security/CurrentUser.java).
- Persistence/operations: [migrations](../../backend/src/main/resources/db/migration), [SlaMonitor](../../backend/src/main/java/com/masterblastermedia/resolveops/ticket/SlaMonitor.java), [Compose](../../compose.yaml), [CI](../../.github/workflows/ci.yml).
- Evidence: [PlatformIT](../../backend/src/test/java/com/masterblastermedia/resolveops/PlatformIT.java), [Playwright](../../frontend/tests/e2e/platform.spec.ts), [engineering report](../qa/ENGINEERING_REPORT.md).

## Reviewed implementation checkpoint

Use the final review for current counts and local measurements. Every numbered answer below has a code pointer; general future-design answers point to the current boundary that would change. See [Current evidence](../qa/FINAL_RELEASE_REVIEW.md) and the [current release review](../qa/FINAL_RELEASE_REVIEW.md).
