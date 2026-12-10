# Engineering trade-offs

| Decision | Benefit | Cost or next step |
|---|---|---|
| Modular monolith | Simple deployment and atomic cross-domain writes | Shared release cadence; enforce package boundaries as code grows |
| Server sessions | HttpOnly credentials and straightforward revocation | Redis dependency; CSRF remains necessary |
| JPA plus explicit JDBC | Entity lifecycle where useful; transparent reporting SQL | Two persistence styles require consistent transaction discipline |
| JUnit 5 with explicit app boot | Preserves the requested test API on current Spring Boot | More setup code than SpringExtension, which now requires JUnit 6 |
| Read-only recruiter demo | No shared visitor data corruption; easy access | Visitors cannot try writes without a local operator account |
| Plain-text knowledge content | Small XSS surface and predictable rendering | No rich formatting or embedded content |
| Polling notifications | Simple authorization and reconnect behavior | Up to 30 seconds of UI latency and periodic requests |
| Bounded synchronous exports | Simple, predictable resource use | Only the first 100 ticket/asset matches; large exports need a job model |
| Offset pagination | Familiar UI and implementation | Deep pages are less efficient than keyset pagination |
| Department support-team labels | Meets basic routing context with little schema overhead | No separate multi-team membership model |
| Environment bootstrap admin | No committed reusable password | Recovery and rotation need deliberate administration |
| Versioned OS patches over pinned bases | Reproducible remediation of scanner findings | Package pins require maintenance as repositories evolve |

A strong interview answer explains the requirement, the alternatives considered, the selected trade-off, and the evidence that it works. Do not describe every choice as universally best. For example, JWTs can be useful for independent API clients; they simply do not solve this same-origin application’s needs better than server sessions.

Read [DECISIONS.md](../architecture/DECISIONS.md) and [the engineering report](../qa/ENGINEERING_REPORT.md) alongside this guide. The report is the authority for what was actually verified.

## Reviewed implementation checkpoint

The review retains the monolith and mixed persistence model. Small department/SLA controllers still contain SQL rather than dedicated services; extracting them is reasonable when behavior grows, but adding pass-through abstractions now would not solve a measured defect. Their last-write-wins updates remain a documented trade-off. See [Small administrative boundary](../../backend/src/main/java/com/masterblastermedia/resolveops/department/DepartmentController.java) and the [current release review](../qa/FINAL_RELEASE_REVIEW.md).
