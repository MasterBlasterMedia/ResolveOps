# Spring Boot request flow

Boot starts [ResolveOpsApplication](../../backend/src/main/java/com/masterblastermedia/resolveops/ResolveOpsApplication.java), discovers components, configures the connection pool and persistence stack, validates Flyway migrations, and starts the embedded servlet server. Auto-configuration is conditional on dependencies and properties; simply adding a low-level library does not always enable its Boot integration.

A ticket request passes through the correlation/security filters, CSRF and authentication checks, DispatcherServlet, controller validation, domain service, repository, Hibernate/JDBC, and PostgreSQL. A DTO returns through the JSON converter. The exception advice converts expected failures into Problem Details.

Constructor injection means Spring supplies dependencies when creating a bean. `TicketService` asks for a repository, current-user resolver, SLA service, audit service, notification service, and JDBC template. Tests can supply mocks for selected collaborators or start the entire application with real containers. Hidden service locators and static global state are unnecessary.

`@Transactional` applies through a Spring proxy. A public service invocation opens or joins a transaction. A runtime exception rolls back related database writes. Calling a transactional method directly from another method on the same object bypasses the proxy, so transaction boundaries belong on externally invoked service methods.

The scheduler in [SlaMonitor](../../backend/src/main/java/com/masterblastermedia/resolveops/ticket/SlaMonitor.java) evaluates a bounded locked batch. The database supplies both row locks and unique keys, so the design does not rely solely on one JVM running at a time. [SlaPolicyStore](../../backend/src/main/java/com/masterblastermedia/resolveops/ticket/SlaPolicyStore.java) demonstrates caching and an after-commit application-event listener for invalidation.

JPA handles entity identity and optimistic versions. JDBC is used deliberately for projections and aggregate queries where explicit SQL is easier to inspect. Both participate in the same Spring-managed datasource transaction. The incident-link test verifies that a failed related update does not leave a history entry.

## Reviewed implementation checkpoint

The outage drill exposed transaction-creation failures outside the original JDBC exception mapping. The advice now maps CannotCreateTransactionException to a sanitized 503, with MVC regression coverage and a real PostgreSQL stop/start drill. See [Exception boundary](../../backend/src/main/java/com/masterblastermedia/resolveops/shared/ApiExceptionHandler.java) and the [current release review](../qa/FINAL_RELEASE_REVIEW.md).
