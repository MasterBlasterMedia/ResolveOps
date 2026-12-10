# Solution direction — read after attempting

These are design notes, not completed implementations or claims of personal work. Match current contracts in the source before coding. The [exercise sheet](LIVE_CODING_EXERCISES.md) contains acceptance criteria and test requirements.

1. Extend the existing ticket specification and count/export parameters together; add category to URL state and reset page to zero.
2. Keep dirty form state within the authenticated page; funnel Escape, backdrop, and Cancel through a single discard decision. Clear it on success/session exit.
3. Add a nullable date in a new Flyway migration. Include it only in a deliberately authorized command; never derive an SLA deadline from it.
4. Preserve submitted values separately from the freshly fetched server record. A user must explicitly reconcile and submit with the current version.
5. Use `UPDATE departments SET ...,version=version+1 WHERE id=? AND version=?`; zero affected rows require a consistent missing/conflict decision. Audit only after success in the same transaction.
6. Convert hour fields to numbers and attach a cross-field error to the ending hour. Mirror the rule with an HTTP negative test, not duplicated enforcement only in React.
7. Aggregate raw resolved durations with `percentile_cont`, then map NULL to an explicit unavailable display. Keep date filtering on creation time if preserving the existing report definition.
8. Save baseline plans and timing distributions before the migration. Compare representative traffic after ANALYZE. A sequential scan can correctly win on small/nonselective data.
9. Compare SQL DATE values, using explicit start/end bounds. Add the same bound values to listing, count, and export without changing ownership predicates.
10. Derive the recipient from `CurrentUser`; update unread rows scoped to that ID. Decide whether a command timestamp bounds concurrently arriving notifications.
11. Reuse the existing knowledge link route and server checks. Limit picker results and support keyboard search/selection without exposing draft content.
12. Use a barrier/latch to start both worker calls together. Verify business effects and uniqueness constraints against actual PostgreSQL after all futures complete.
13. Persist outbox state in the business transaction. Dispatch later, retry with backoff, and make the external transport idempotent where possible. Keep the demo transport a no-op.
14. A manifest from an unrelated live query is not a consistent backup manifest. Derive it from the restored snapshot or coordinate an exported PostgreSQL snapshot for both operations.
15. Migrate with an owner identity, then serve with table/sequence privileges only. Ensure future migrations grant access to new objects and verify denied DDL as the runtime identity.

None of these notes replaces running the tests, reading query plans, or explaining the behavior yourself.
