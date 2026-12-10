# Hands-on exercises and personal evidence

These exercises are **not completed by the repository owner merely because this file exists**. Work on your own feature branch, write a short design note, implement the change, add meaningful tests, and explain your result without reading generated prose.

1. **Understand request flow.** Set breakpoints in TicketController, TicketService, and TicketRepository. Create a ticket and trace authentication, validation, transaction start, SQL, and DTO serialization. Draw the flow from memory.
2. **Add a ticket category.** Introduce a controlled category model consistently across database, DTO validation, UI, and fixtures. Explain how you migrate existing free-text categories.
3. **Add a saved filter endpoint.** Model per-user saved ticket filters with a Flyway migration. Implement owner-scoped CRUD and cross-user denial tests. Add an accessible React selector.
4. **Improve ticket assignment.** Show technician workload beside each assignee. Use a bounded aggregate endpoint and query caching; avoid one request per technician.
5. **Write a concurrency test.** Run two simultaneous updates against the same ticket version. Prove exactly one succeeds and the other receives 409 without a partial audit record.
6. **Extend SLA calendars.** Add a configurable lunch break or working weekdays. Write tests for a deadline that crosses the break and a daylight-saving boundary. Explain the difference between wall time and elapsed time.
7. **Investigate a slow query.** Generate 100,000 synthetic tickets in a disposable database. Capture EXPLAIN plans before and after an index change. Record actual timings and write overhead; do not invent results.
8. **Improve article search.** Add PostgreSQL full-text search with ranked results and a migration. Test that drafts remain hidden from employees and the demo.
9. **Refactor API projections.** Replace one map-based resource response with a Java record and a matching TypeScript interface. Preserve a documented API contract and update tests.
10. **Implement notification preferences.** Add recipient-owned settings, preserve mandatory security messages, and prove one user cannot change another user’s settings.
11. **Add component tests.** Test TicketForm’s successful creation, server validation failure, stale-version handling, and employee-disabled assignment controls. Use user-visible assertions rather than internal implementation details.
12. **Review accessibility manually.** Navigate all key flows using only the keyboard. Test zoom at 200%, mobile layout, error focus, and a screen reader. Record failures, fixes, and remaining uncertainty.
13. **Practice recovery.** Create a uniquely named synthetic ticket, back up, restore to a separate database, and verify that exact ticket and its history. Describe recovery time and what data could be lost between backups.
14. **Harden database privileges.** Separate migration owner and runtime roles. Prove the runtime can perform normal workflows but cannot drop tables or alter migrations.
15. **Plan SSO.** Write an ADR comparing OIDC to local accounts. Implement only after understanding redirect validation, session establishment, role mapping, and CSRF requirements.

## Personal completion log

| Exercise | Date | Your commit | Tests you ran | What you can explain independently |
|---|---|---|---|---|
| Not yet recorded | — | — | — | — |

Keep the initial AI-assisted implementation separate from your own changes. In an interview, show a specific exercise commit and explain a bug you found, the alternatives you considered, and the test that protects the fix.

## Reviewed implementation checkpoint

The concurrent-update regression is now present in the AI-assisted reviewed baseline; reimplementing or explaining it does not retroactively establish personal authorship. Use the expanded fifteen-exercise sheet and keep solutions separate while practicing. See [Expanded exercise sheet](LIVE_CODING_EXERCISES.md) and the [current release review](../qa/FINAL_RELEASE_REVIEW.md).
