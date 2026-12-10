# Java concepts in real code

The project compiles with `--release 21`; the container runs Java 21. [TicketDtos](../../backend/src/main/java/com/masterblastermedia/resolveops/ticket/TicketDtos.java) uses records for immutable request and response values. Records generate value-oriented accessors, equality, and constructors. They are appropriate for DTOs but do not replace a mutable JPA entity with lifecycle and proxy requirements.

[Ticket](../../backend/src/main/java/com/masterblastermedia/resolveops/ticket/Ticket.java) is a JPA entity. Its fields are private, and services control business mutations. [Priority](../../backend/src/main/java/com/masterblastermedia/resolveops/ticket/Priority.java) and [TicketStatus](../../backend/src/main/java/com/masterblastermedia/resolveops/ticket/TicketStatus.java) constrain valid states. Enum names are persisted as strings, avoiding ordinal corruption if constants are reordered.

[TicketWorkflow](../../backend/src/main/java/com/masterblastermedia/resolveops/ticket/TicketWorkflow.java) uses a map of sets to express permitted transitions. A set gives clear membership semantics. `Instant`, `LocalDate`, and `ZoneId` represent different time concepts; using one indiscriminately would make deadlines and reporting ambiguous.

Constructor injection makes dependencies explicit and supports test doubles. [TicketRepository](../../backend/src/main/java/com/masterblastermedia/resolveops/ticket/TicketRepository.java) is an interface because Spring Data supplies an implementation; creating an interface for every class would add indirection without a need. [PageResponse<T>](../../backend/src/main/java/com/masterblastermedia/resolveops/shared/PageResponse.java) uses generics so pagination preserves the row type.

Streams are used for DTO mapping and bounded collection transformations. They are not used to load entire tables and aggregate reports in Java. SQL performs that work near the data. Exceptions distinguish business conflicts from infrastructure failures. [BusinessException](../../backend/src/main/java/com/masterblastermedia/resolveops/shared/BusinessException.java) carries an HTTP-appropriate category, while the advice translates it into a safe response.

Explain equality carefully: identifiers use `Objects.equals` when nullable, enum comparisons use `==`, and value records compare fields. Thread safety also matters: Spring services are singletons, so they keep dependencies and immutable configuration, not mutable per-user state.

## Reviewed implementation checkpoint

Review regression: an unchanged RESOLVED or CLOSED state still requires a resolution explanation. Reopening resets the response timestamp only on the actual transition, not every later edit. See [Workflow invariant](../../backend/src/main/java/com/masterblastermedia/resolveops/ticket/TicketWorkflow.java) and the [current release review](../qa/FINAL_RELEASE_REVIEW.md).
