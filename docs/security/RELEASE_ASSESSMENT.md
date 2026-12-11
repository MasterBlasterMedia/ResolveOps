# Release security assessment

Review date: December 10, 2026. Scope: source, tests, migrations, configuration, runtime images, reachable Git history, and the local Docker deployment. This is an internal engineering review, not an independent penetration test or security certification.

## Findings corrected

| Priority | Finding | Change and evidence |
|---|---|---|
| P1 | Expired client sessions retained private query data and displayed confusing mutation failures | API expiry signal plus cache purge; unit tests and browser cookie-expiry/re-entry regression |
| P1 | Proxy identity was not configured consistently for application rate limits | Forwarded processing enabled only behind private Nginx, which overwrites client identity and clears `Forwarded`; forged-header drill confirms test addresses do not become Redis limit keys |
| P2 | Incident/article wildcard stripping changed literal search meaning and accepted unbounded search text | Parameterized literal escaping plus 180-character bounds; integration negative tests |
| P2 | Database transaction acquisition failures returned generic 500 responses | Known infrastructure exceptions mapped to sanitized 503; three MVC regressions and real PostgreSQL outage/recovery verified |
| P2 | Completed-ticket escalation and same-state resolved edits weakened lifecycle invariants | Explicit service/workflow rejection and regression tests |

The [threat model](THREAT_MODEL.md) remains the detailed role matrix. No new authentication system or unnecessary service abstraction was introduced.

## Controls exercised

| Risk | Actual evidence |
|---|---|
| Broken access control / IDOR | PlatformIT tests employee ticket/asset scope, reports, notification ownership, draft visibility, internal notes, staff/admin commands, and every demo mutation category |
| Session fixation / revocation | Authentication rotates session; tests cover independent visitors, logout, password reset replay, account version changes, deactivation, and deleted Redis sessions |
| CSRF | Missing token rejected even at login; same-origin client attaches token to writes; browser mutations use the deployed filter chain |
| SQL injection | Bound JDBC parameters and Criteria predicates; allowlisted sort fields; literal wildcard tests. Review found no user-supplied SQL identifiers |
| XSS | React renders knowledge as text; no dangerouslySetInnerHTML. CSP/frame/content-type headers are configured; no rich-text sanitizer is claimed |
| Mass assignment | Request DTOs and unknown-property rejection; requester derived from session; overposting regression |
| CSV formulas / scope | Csv unit tests neutralize formula prefixes and quoting; export authorization follows list scope; assignment filter regression |
| Resource exhaustion | Page/export/search/body/report-window limits, Redis quotas, Nginx rate limits, bounded scheduled claims; no saturation/DoS-resilience claim |
| Race conditions | Simultaneous ticket updates produce exactly one winner and one 409 with one audit effect; worker deduplication and incident rollback tests |
| Sensitive disclosure | Known problem responses omit database details; no password hashes returned; ignored credentials/backups reviewed; public content uses synthetic records |
| Private networking | Only loopback frontend port published; PostgreSQL/Redis have no host mappings; Java/Nginx non-root and hardened runtime settings verified |

## Scans

- npm audit of the locked tree: **0 reported vulnerabilities** (all severities), 387 dependency entries.
- Trivy 0.77, digest pinned in CI: **0 HIGH/CRITICAL findings** in each rebuilt backend, frontend, PostgreSQL, and Redis runtime image. Java dependency analysis included. Lower severities are not asserted absent; no ignore list was introduced.
- Secret scanning includes archived trees for **every reachable Git commit**, plus the final staged source tree. This catches removed secrets present in earlier reachable revisions, not just HEAD. CI now fetches full history and scans each reachable tree too.
- Git integrity check passes; an unreachable temporary tree from a prior staged-source archive is harmless and not a published commit. No Git objects were rewritten to hide findings.

The [final review](../qa/FINAL_RELEASE_REVIEW.md) records final scan counts and release status. Private raw logs and dumps remain in ignored `.runtime`; tracked evidence contains no session cookies, passwords, reset tokens, or host credentials.

## Remaining boundaries

1. The database account owns the schema. Separate migration/runtime privileges before a confidential or production deployment.
2. Public TLS, trusted outer proxy configuration, secure secrets, monitoring, offsite backups, and capacity limits need host-specific validation. No public deployment has occurred.
3. The demo shares read-only synthetic business records; independent sessions are not tenant isolation. Never connect it to confidential data.
4. Redis is a private, ephemeral dependency without persistence in this deployment. Restart signs visitors out and resets quotas/cache; data remains in PostgreSQL. Managed Redis authentication/TLS settings require provider integration.
5. Audit rows are application-protected, not tamper-proof against a database administrator. Correlation IDs are not yet integrated into structured logging/MDC.
6. Recovery is administrator-mediated; there is no email verification, MFA/SSO, malware-scanned attachment pipeline, or external security assessment.
7. After approved source publication, the active main-branch ruleset blocks force pushes and deletion. The `release` environment requires owner review with administrator bypass disabled; private vulnerability reporting and secret push protection are enabled. CI outcomes are recorded in the [final review](../qa/FINAL_RELEASE_REVIEW.md). Container distribution still has a [license/notice gate](../deployment/LICENSING.md).

Re-scan immediately before any public release. A zero scanner result only describes the checked artifacts and known database at the scan time.
