# Threat model and permissions

## Trust boundaries

An untrusted browser crosses the Nginx edge into Spring Security. The application uses a private PostgreSQL network for durable business records and a private Redis network for sessions, quotas, and policy caches. No browser receives a database credential, password hash, reset-token digest, or session secret. External email and file upload integrations are absent.

| Capability | Administrator | IT Manager | Technician | Employee | Demo Viewer |
|---|---|---|---|---|---|
| View dashboard | Organization | Organization | Organization | Own tickets/assets | Synthetic organization |
| Read tickets | All | All | All | Own only | Synthetic all |
| Create ticket | Yes | Yes | Yes | Yes | No |
| Edit title/description | All | All | All | Own | No |
| Assign/prioritize/work/resolve | Yes | Yes | Yes | No | No |
| Close/reopen | Valid transitions | Valid transitions | Valid transitions | Own, eligible | No |
| Read/write internal notes | Yes | Yes | Yes | No | No |
| Incidents and asset writes | Yes | Yes | Yes | No | No |
| Read assets | All | All | All | Assigned only | Synthetic all |
| Knowledge drafts | All | All | Read all; edit own | No | No |
| Publish knowledge | Yes | Yes | No | No | No |
| Account/department writes | Yes | No | No | No | No |
| Employee administration read | Yes | Yes | Directory only | Directory only | Synthetic directory |
| SLA policy writes | Yes | Yes | No | No | No |
| Reports / audit | Both | Both | No | No | Reports only |
| Notifications | Own | Own | Own | Own | Read fixed synthetic inbox |
| Password token issuance | Yes | No | No | No | No |

Read-only directory access exposes display names, roles, and department IDs for organization collaboration; full employee email/status listings require management or demo access. Demo access must only be enabled on synthetic-data deployments.

## Threats and implemented controls

| Risk | Controls | Residual assumptions |
|---|---|---|
| Broken access control / IDOR | CurrentUser resolves active account on each operation; ticket/asset reads include ownership predicates; foreign resources return 404; staff/manager/admin checks guard commands | Maintain checks in every future service; test new routes with all roles |
| Credential stuffing | BCrypt cost 12; Redis atomic attempt counters per address and account digest; generic invalid-login message; login audit without secrets | No MFA/SSO; edge proxy currently causes a conservative shared backend address bucket |
| CSRF / fixation | Synchronizer CSRF token for login and mutations; HttpOnly SameSite session cookie; login invalidates prior session; token is fetched again after authentication | HTTPS and Secure cookies required publicly |
| Stolen/revoked credentials | Password/role updates increment account version; each operation rejects outdated sessions; deactivated accounts immediately lose access | An idle Redis session may remain stored until expiry but cannot access protected services |
| XSS | React escapes text; articles/comments render as text, never `dangerouslySetInnerHTML`; CSP restricts scripts, objects, frames and base URLs | Inline style permission is needed by MUI/Emotion; introducing rich HTML requires a separate sanitizer design |
| SQL injection | Bound JDBC values, JPA criteria, enumerated sort fields; numeric identifiers only in the small reporting expression | Review every new dynamic SQL fragment |
| Overposting | Validated request records; unknown fields rejected; no entity binding | Some read projections use maps with explicitly selected columns; preserve that whitelist |
| Race conditions | JPA versions and JDBC expected-version predicates; transactions include audit and notification writes | Department and SLA policy edits currently use last-write-wins; add versioning if concurrent administration is common |
| Duplicate scheduled effects | Transactional SKIP LOCKED batch selection, escalation state, unique notification keys | No distributed queue; worker throughput is bounded at 100 tickets/minute per scheduler |
| Resource exhaustion | Edge request rate/burst limit, 128 KB request body limit, bounded pages, export caps, report range limits, Redis maxmemory/noeviction, production memory bounds | Load/capacity testing and per-user global quotas remain future hardening |
| Reset-token theft/replay | Random 256-bit token, only digest stored, 15-minute expiry, one-use atomic UPDATE, prior tokens invalidated | Administrator must verify identity and privately deliver token; no external mail provider |
| Sensitive logging | No passwords, request bodies, or raw reset tokens logged; generated correlation IDs; generic API errors | Operators control log access and retention; full SQL error logs must not contain real sensitive content |
| Container/dependency compromise | Pinned base digests and CI action SHAs, non-root app processes, read-only filesystems, capability drops, scans and dependency updates | Docker host administrators remain privileged; scanner results are point-in-time evidence |
| CSV formula injection | Quote/escape fields and prefix spreadsheet formula introducers | Consumers should still treat exports as untrusted documents |

## Findings and release boundary

Actual scan results and remediations are recorded in [the engineering report](../qa/ENGINEERING_REPORT.md). No vulnerabilities are suppressed to force a pass. Production readiness also requires TLS, managed secrets, operational alerting, recovery objectives, load tests, and a separate migration/runtime database identity. The current database application identity owns the schema for a straightforward Compose demonstration.

The audit table has no mutation API, but a privileged database administrator can alter it. It is an application audit trail, not tamper-proof evidence. A durable outbox/external audit sink would be the next step for regulated requirements.

See [SECURITY.md](../../SECURITY.md) for reporting guidance.
