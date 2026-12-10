# Database design

Start with the [data dictionary](../architecture/DATABASE.md) and [Flyway migrations](../../backend/src/main/resources/db/migration). Users belong to departments; tickets reference requesters, assignees, optional assets and incidents; comments and version rows preserve history. Foreign keys and unique constraints enforce facts that must remain true regardless of the application path.

Normalization avoids repeating department names and user details on every ticket. A label change then has one source of truth. Some small configuration attributes, such as holiday dates and tags, use bounded strings as a deliberate simplification. Explain that choice honestly and describe how reusable calendars or searchable tag entities would change the model.

Indexes should match actual access patterns. Employee ticket reads benefit from requester/creation indexes. Technician queues use assignee/status. Unresolved deadlines use a partial index. Every index has write and storage costs; adding one to every column is not a strategy.

The application avoids N+1 behavior by using scalar identifiers on the ticket aggregate and joined SQL projections elsewhere. It disables Open Session in View, so controllers cannot accidentally trigger lazy database reads during JSON rendering. Reports aggregate in SQL instead of pulling entire tables into Java.

Optimistic concurrency is appropriate when conflicting edits are uncommon. Clients send a version; stale updates fail with 409. The scheduled worker uses pessimistic row locks because multiple workers must claim bounded work. These are different concurrency tools for different access patterns.

Transactions make the ticket update, audit event, and notification one unit. PostgreSQL isolation does not automatically solve every race; version predicates and unique deduplication keys are still necessary. The database also checks that unresolved tickets have no resolution timestamp, preventing a seed-data error from becoming a permanent reporting inconsistency.

## Reviewed implementation checkpoint

The dashboard review distinguishes the current operational snapshot from a report’s creation-date cohort. SQL fixture comparisons protect old outstanding tickets from disappearing from operational cards. The performance report records small-dataset EXPLAIN results; a sequential scan is not automatically a defect. See [Reporting SQL](../../backend/src/main/java/com/masterblastermedia/resolveops/reporting/ReportingService.java) and the [current release review](../qa/FINAL_RELEASE_REVIEW.md).
