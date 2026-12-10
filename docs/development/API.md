# API guide

All business endpoints live under `/api/v1`. The generated contract at `/v3/api-docs` and Swagger UI describe DTO shapes. JDBC read projections use database-style `snake_case` keys; ticket and session record DTOs use `camelCase`. This is an explicit current API inconsistency to unify in a future version, not a silent frontend conversion.

## Authentication sequence

1. GET `/auth/csrf` with cookies enabled. Read the `token` and `headerName` values.
2. POST `/auth/login` with `{ "email": "…", "password": "…" }`, or POST `/auth/demo`, including that CSRF header.
3. Fetch `/auth/csrf` again after login. Login rotates the session and clears the old token.
4. Send the new CSRF token for POST/PUT/PATCH/DELETE. The browser sends the HttpOnly session cookie automatically on the same origin.
5. POST `/auth/logout` with CSRF to invalidate the session.

`/auth/me` returns only public account fields. Redis sessions expire after 30 minutes of inactivity. Every protected service resolves the active account and compares the session's account version to the database; password or role changes invalidate previous access.

## Common routes

| Route | Operations |
|---|---|
| `/tickets` | GET paginated/filterable list; POST create |
| `/tickets/{id}` | GET detail; PUT expected-version update |
| `/tickets/{id}/comments` | GET visible comments; POST comment/note |
| `/tickets/{id}/history`, `/tickets/{id}/escalate` | GET history; POST escalation |
| `/tickets/export`, `/assets/export` | GET CSV, capped at 100 authorized matching rows |
| `/incidents`, `/assets`, `/knowledge-articles` | GET list, POST create, GET/PUT `{id}` |
| `/incidents/{id}/tickets` | POST ticket ID and expected ticket version |
| `/incidents/{id}/timeline`, `/assets/{id}/history` | GET timeline/history |
| `/knowledge-articles/{id}/versions`, `/knowledge-articles/{id}/tickets` | GET staff-only versions; POST related ticket link |
| `/users`, `/users/directory`, `/departments` | Administrative commands and bounded directory projections |
| `/sla-policies`, `/sla-policies/{priority}` | GET policies; manager PUT configuration |
| `/notifications`, `/notifications/{id}/read` | GET recipient inbox; POST mark own notification read |
| `/dashboard`, `/reports?from=YYYY-MM-DD&to=YYYY-MM-DD` | GET scoped database analytics |
| `/reports/export`, `/audit-events` | Authorized CSV reports and paginated audit trail |

Ticket filters: `search`, `status`, `priority`, `mine`, `page`, `size`, `sort` (`created`, `title`, `deadline`). Pages are zero-indexed, default size 20, maximum 100. Invalid pagination and date ranges are rejected. Reports use inclusive UTC calendar dates, with a maximum two-year range. Inventory summaries show current state even when ticket/incident report dates are historical.

## Status and errors

Creation returns 201. Validation returns 400; unauthenticated protected data requests return 401; role failures return 403; missing or foreign employee resources return 404; stale writes or invalid transitions return 409; authentication quotas return 429. Expected service errors use RFC 9457 `ProblemDetail` with a generated correlation ID. Authentication filter errors have a small problem JSON body. Unexpected failures do not return stack traces or SQL.

Public inputs are records with validation. Unknown JSON fields fail deserialization, preventing silent overposting. JPA entities are not serialized. Search parameters are bound; permitted sort columns are selected from an allowlist. CSV cells are quoted and spreadsheet formula prefixes are neutralized.

## Password recovery

POST `/auth/password-reset/request` always returns 202 for a valid request shape. No account-existence result is exposed and no mail is sent. An administrator verifies identity and POSTs `/auth/password-reset/issue/{userId}`. The returned token is shown once, expires in 15 minutes, and is stored only as a digest. The verified user POSTs `/auth/password-reset/complete` with `token` and a 14–72 character password. Consumption and password update are atomic; reuse fails and existing account sessions lose access.
