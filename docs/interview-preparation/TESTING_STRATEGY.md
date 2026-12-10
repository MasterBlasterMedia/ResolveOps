# Testing strategy

Use three levels of evidence. Unit tests isolate decisions; integration tests validate real framework/database behavior; browser tests validate user workflows through the deployed stack. Each level catches failures the others can miss.

[TicketWorkflowTest](../../backend/src/test/java/com/masterblastermedia/resolveops/ticket/TicketWorkflowTest.java) verifies valid/invalid transitions, resolution requirements, and reopen boundaries. [SlaCalendarTest](../../backend/src/test/java/com/masterblastermedia/resolveops/ticket/SlaCalendarTest.java) checks working hours, holidays, time zones, and both daylight-saving changes. Mockito tests prove that unauthorized calls stop before persistence side effects.

[PlatformIT](../../backend/src/test/java/com/masterblastermedia/resolveops/PlatformIT.java) starts PostgreSQL and Redis Testcontainers and the real Spring HTTP server. Its JUnit 5 lifecycle boots the application explicitly because Spring 7’s `SpringExtension` requires JUnit 6. It does not replace persistence with H2 or bypass security filters. Tests check CSRF, cookies, account changes, cross-user access, stale writes, rollback, cache eviction, and notification ownership.

Vitest and Testing Library check forms, API-client behavior, table states, hooks, and permission-aware navigation. [Playwright](../../frontend/tests/e2e/platform.spec.ts) signs in through the actual UI and completes ticket, incident, asset, and article workflows across Chromium, Firefox, and WebKit. The demo test makes an unauthorized write directly to the API to verify that frontend restrictions are not the only defense.

JaCoCo enforces an 80% backend line-coverage floor. Coverage is a signal about unexecuted code, not proof of correctness. Inspect behavior and branch coverage, especially negative authorization cases. The frontend unit report does not instrument browser execution; do not add its percentage to E2E results or present it as whole-application coverage.

Accessibility tests use axe tags for WCAG A/AA checks. They found real contrast and list-markup defects during development. Keyboard review, assistive-technology testing, and human judgment are still needed. See the engineering report for executed results, not just configured commands.

## Reviewed implementation checkpoint

Additional regressions cover literal wildcard search, dashboard scope, reopened response timestamps, completed-ticket escalation, CSV filters, simultaneous updates, expired Redis sessions, infrastructure errors, and existing asset dates. The expanded Chromium suite adds seven widths, interrupted reads, public documentation, keyboard entry, and an administrative dialog. See [Release browser checks](../../frontend/tests/e2e/release-review.spec.ts) and the [current release review](../qa/FINAL_RELEASE_REVIEW.md).
