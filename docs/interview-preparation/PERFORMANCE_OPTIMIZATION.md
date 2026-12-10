# Performance decisions

Begin with measurements and access patterns. ResolveOps already avoids unbounded list queries, caps report ranges, paginates tables, and performs aggregations in PostgreSQL. These choices reduce avoidable work without inventing a distributed architecture.

[ReportingService](../../backend/src/main/java/com/masterblastermedia/resolveops/reporting/ReportingService.java) uses aggregate projections. [TicketService](../../backend/src/main/java/com/masterblastermedia/resolveops/ticket/TicketService.java) pushes filtering and ownership into database predicates. Joined projections avoid loading each employee/department separately. Hikari limits connections so incoming requests cannot create an unlimited number of database sessions.

`SlaPolicyStore` caches four mostly stable policies in Redis. Policy writes evict after commit. Permissions are not cached because immediate deactivation is more valuable than saving a small identity query. Cache invalidation is part of the write workflow, not an afterthought.

The frontend caches server state and lazy-loads business routes. The chart library is loaded with the dashboard route. The main bundle still has room for optimization; the build reports large chunks. An improvement should measure compressed transfer size, parse time, and user-visible latency before and after splitting dependencies.

At larger scale, investigate `EXPLAIN (ANALYZE, BUFFERS)` for representative queries, trigram/full-text search, keyset pagination, report pre-aggregation, and asynchronous exports. Use a production-like dataset and record results. No load-test throughput or latency claim has been made for this project.

The SLA worker uses bounded batches and `SKIP LOCKED`. It will lag if incoming overdue work exceeds capacity. Monitoring queue age and batch duration should guide scheduling or worker changes. Adding more replicas without understanding database contention would not automatically improve throughput.
