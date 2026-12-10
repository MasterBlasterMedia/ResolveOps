# Development roadmap and boundaries

This is proposed work, not a list of delivered features. The [release review](../qa/FINAL_RELEASE_REVIEW.md) is the authority for current results.

## Before a public hosted deployment

1. Separate migration-owner and runtime database identities; prove runtime DDL denial and successful CRUD/upgrade.
2. Validate TLS, secure cookies, trusted proxy identity, actual public DNS, resource limits, and provider-specific Redis/database credentials on the selected host.
3. Establish encrypted offsite backup retention, a restored-record drill, alert ownership, and realistic recovery objectives.
4. Complete binary attribution/corresponding-source review before publishing GHCR images; configure protected release and default-branch policies after owner approval.

## Improve the existing demonstration

- Expand React component coverage around success/conflict/error mutations; current unit coverage measures only imported files.
- Measure and reduce the main/MUI and chart bundles. Evaluate compression for static assets without compressing secret-bearing dynamic responses indiscriminately.
- Add typed response records for generic resources and consistent API field names in a compatible revision.
- Add version checks for department/SLA administration, accessible UI article-ticket linking, and clearer stale-edit reconciliation.
- Complete manual NVDA/VoiceOver, zoom, focus-order, and all-dialog accessibility reviews. Automated axe and scripted keyboard checks are partial evidence.
- Add structured logs with correlation context and restricted metrics. Current correlation IDs appear in responses, not an MDC trace pipeline.

## Only when requirements justify expansion

OIDC/SSO and MFA; attachment storage plus malware scanning; normalized team membership; configurable shift calendars; asynchronous large exports; durable external notification outbox; ranked full-text search; tenant isolation; high availability. Each requires its own threat model, migration, operational plan, and tests.

Current limits: single organization, synthetic read-only shared demo, no email delivery, administrator-mediated reset, no attachments or rich text, 100-record CSV bounds, polling notifications, simple daily SLA window, small local performance dataset. No claim of production adoption, multitenancy, exhaustive security, or enterprise-scale throughput is made.
