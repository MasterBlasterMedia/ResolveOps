# ResolveOps v1.0.0-rc.1

Local release candidate targeting **v1.0.0**. Source publication was approved and completed on December 10, 2026 at [MasterBlasterMedia/ResolveOps](https://github.com/MasterBlasterMedia/ResolveOps). No final GitHub release or public container image has been created.

ResolveOps connects employee support requests, technician workflows, incidents, assets, knowledge, SLA commitments, notifications, and management reporting. The candidate adds an anonymous portfolio introduction and local technical references, corrects defects found during an independent code/workflow review, and records actual local verification.

## Corrected behavior

Operational dashboard cards now include older outstanding tickets. Reopened tickets keep their response timestamp during subsequent edits. Completed tickets reject escalation, and resolved/closed edits still require a resolution. Ticket CSV respects assignment filters and sorting; report CSV retains additional measures. Literal wildcard searches and invalid timezone errors behave consistently.

Expired sessions clear private client caches. Existing asset dates remain valid when editing. Global search resets pagination, article versions are readable, missing directory/history/notification requests produce visible errors, and table keyboard access/status contrast are improved. Database connection acquisition failures return sanitized 503 responses.

## Verification and study material

100 backend tests, 25 frontend tests, and 14 browser scenarios passed locally. Backend line coverage is 93.51%; frontend imported-file line coverage is 58.60%. Runtime and dependency scans, full-history secret review, clean initialization, restart/persistence, backup/restore, responsive and accessibility checks, and controlled performance measurements are documented in the [final review](FINAL_RELEASE_REVIEW.md).

All fourteen interview guides now reference the reviewed implementation. New material includes fifteen live coding exercises, separate solution directions, and a seven-minute walkthrough. AI-assisted work is explicitly distinguished from the owner's future independent exercise commits.

## Upgrade and release gates

No new schema migration was introduced by this review; existing V1/V2 remain unchanged. Back up before recreating containers. Build the candidate with `docker compose up --build -d`; an existing database and generated local credential volume are preserved.

Source publication is approved. GitHub CI and remote link verification are tracked in the [final review](FINAL_RELEASE_REVIEW.md). Binary distribution additionally needs the documented license/notice/source gate; public hosting needs the production controls and separately approved infrastructure. See [licensing](../deployment/LICENSING.md), [operations](../deployment/OPERATIONS.md), and [hosting comparison](../deployment/HOSTING_COMPARISON.md).

No new migration does not guarantee universal downgrade safety. Retain the prior artifact and backup, test your specific upgrade, and do not overwrite a production database with synthetic demo data.
