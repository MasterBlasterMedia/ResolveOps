# REST API design

The `/api/v1` prefix makes the public contract explicit. Resource nouns identify collections and records. POST creates a resource, GET reads it, and PUT sends the editable representation with an expected version. Separate action routes express operations such as escalation, linking, and password recovery when a simple resource update would obscure a business event.

Request records are not entities. [TicketDtos](../../backend/src/main/java/com/masterblastermedia/resolveops/ticket/TicketDtos.java) prevents a caller from choosing requester identity during creation. The service derives identity from authentication. Bean Validation rejects malformed input; domain logic rejects invalid state transitions. Unknown properties are rejected rather than silently accepted.

HTTP status codes communicate outcomes: 201 creation, 400 invalid input, 401 authentication needed, 403 insufficient permissions, 404 unavailable resource, 409 stale version or workflow conflict, and 429 exceeded quota. [ApiExceptionHandler](../../backend/src/main/java/com/masterblastermedia/resolveops/shared/ApiExceptionHandler.java) adds correlation IDs without exposing internal exception details.

Pagination, filter parameters, and sorting are server-side. Bounds protect resources. CSV exports use the same authorization scope and defend against formula injection. Date-range reports state their UTC interpretation and distinguish historical ticket metrics from current asset inventory.

Swagger documents the actual controllers and DTOs. It does not replace tests or authorize requests. Cookie authentication and CSRF still apply to interactive API calls. See [API.md](../development/API.md) for the exact request sequence.

A useful improvement to discuss is consistency: tickets use typed camelCase response records, while some JDBC projections return selected snake_case fields. A future API revision should introduce explicit response records throughout without breaking existing clients unexpectedly.

## Reviewed implementation checkpoint

Known database connection/transaction acquisition failures now return 503 with safe Problem Details. CSV report rows include additional measures rather than silently dropping them. Ticket CSV honors assignment filters and sort order. See [Report export contract](../../backend/src/main/java/com/masterblastermedia/resolveops/reporting/ReportingController.java) and the [current release review](../qa/FINAL_RELEASE_REVIEW.md).
