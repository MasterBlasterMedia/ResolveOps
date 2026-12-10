# Local performance assessment

Measured December 10, 2026. This is a small, bounded read-workload evaluation, not a throughput ceiling, service-level promise, or enterprise-scale benchmark. [Machine-readable evidence](evidence/performance.json) and [query plans](evidence/query-plans.txt) are committed without cookies or credentials.

## Environment and method

Windows workstation: AMD Ryzen 7 7700X, 16 logical processors, 127.6 GiB host RAM; Docker Desktop Linux engine 29.8.2 had 16 CPUs and 62.61 GiB available. Node 24.15.0 drove requests through loopback Nginx. Runtime Java is Temurin 21; PostgreSQL 18 and Redis 8 are the pinned Compose images. This is a shared development workstation, not a dedicated benchmark machine. Brief local unit-test activity overlapped the beginning; no browser workload or image build was running during the measured 10-session group.

The separate `resolveops-review-clean` stack contained **500 tickets, 200 assets, 101 users, 50 incidents, 30 articles, 10 departments, and two migrations**, without an administrator account. Its database came from an empty volume. HTTP sessions were independent read-only demo sessions; rate limits remained enabled. Database/application caches were warm from setup and an earlier exploratory run.

The [Node harness](../../scripts/performance.mjs) ran sequential 1-, 5-, and 10-session groups, each with 20 reads per session and at most one request/second/session. Four endpoints rotated equally. Total: **320 requests over approximately 60 seconds**, excluding session setup and final resource sampling. Response time includes HTTP headers and complete body consumption. Median/p95 use nearest-rank over each endpoint/group; five samples cannot give a stable tail estimate. A second completed run supplies the published results.

## API measurements

All values are milliseconds. Every recorded response was HTTP 200: **0/320 errors (0%)**. Ten sessions means concurrent clients pacing their requests; it does not imply ten requests were always executing simultaneously.

| Sessions | Endpoint | Requests | Median | p95 |
|---|---|---:|---:|---:|
| 1 | Dashboard | 5 | 11.88 | 12.33 |
| 1 | Ticket list, 20 rows | 5 | 10.40 | 11.01 |
| 1 | Full-year report | 5 | 12.88 | 14.40 |
| 1 | VPN search, deadline sort | 5 | 11.29 | 16.26 |
| 5 | Dashboard | 25 | 10.23 | 11.35 |
| 5 | Ticket list | 25 | 9.87 | 10.51 |
| 5 | Full-year report | 25 | 11.27 | 12.44 |
| 5 | VPN search | 25 | 9.87 | 10.81 |
| 10 | Dashboard | 50 | 11.07 | 12.00 |
| 10 | Ticket list | 50 | 11.41 | 12.65 |
| 10 | Full-year report | 50 | 12.32 | 13.99 |
| 10 | VPN search | 50 | 10.20 | 17.77 |

Exact paths are in the evidence: `/dashboard`, `/tickets?page=0&size=20`, `/reports?from=2026-01-01&to=2026-12-31`, and `/tickets?search=VPN&sort=deadline`. No write load, saturation search, multi-hour soak, public network latency, or multi-replica test was performed.

## Runtime resources

Twelve `docker stats --no-stream` samples were taken during the workload. Docker CPU percentages use approximately 100% for one logical CPU; they are not percentages of the full 16-CPU host. Sampling can miss brief spikes.

| Container | Peak sampled memory, MiB | Mean sampled CPU | Peak sampled CPU |
|---|---:|---:|---:|
| Java backend | 707.40 | 4.31% | 9.13% |
| Nginx frontend | 15.83 | 0.16% | 0.32% |
| PostgreSQL | 86.54 | 1.43% | 5.56% |
| Redis | 8.05 | 1.12% | 2.21% |

Sum of individual memory peaks: about 818 MiB, not necessarily simultaneous. The unconstrained local Java process can grow beyond this snapshot. The production configuration sets memory limits; the selected hosted deployment still needs an actual resource-constrained acceptance run.

## Browser measurements

[Playwright measurement script](../../scripts/browser-performance.mjs): headless Chromium 159.0.8154.6, 1440×900 viewport, fresh browser context per navigation, unthrottled localhost, five samples per view. Dashboard/ticket views reuse one valid demo session but have cold browser caches. Ready time ends when the data-backed heading appears; load timing comes from Navigation Timing. LCP uses PerformanceObserver with a one-second observation window after readiness. These are not Lighthouse scores, mobile throttling, INP, or field Core Web Vitals.

| View | Ready median | Ready p95 | Median LCP | Median document load |
|---|---:|---:|---:|---:|
| Anonymous introduction | 124 ms | 897 ms | 124 ms | 51 ms |
| Dashboard | 413 ms | 914 ms | 412 ms | 49 ms |
| Ticket list | 417 ms | 420 ms | 420 ms | 49 ms |

With five samples, p95 is the maximum. Differences between first and later samples reflect browser/process/cache warm-up and should not be read as a statistically robust percentile. Browser execution ran separately from the API load groups. The local custom scripts were used instead of claiming unexecuted k6 or Lighthouse runs.

## PostgreSQL plans

Single EXPLAIN ANALYZE/BUFFERS executions on the same 500-row ticket dataset, after the workload:

| Representative SQL | Actual execution | Observed plan |
|---|---:|---|
| Requester 74 list, created_at DESC, LIMIT 20 | 0.183 ms | Bitmap index/heap scan on requester/creation index, sort; six rows returned |
| Operational count and resolution-duration average | 0.160 ms | Sequential scan + aggregate over 500 rows |
| 2026 creation cohort grouped by priority | 0.114 ms | Sequential scan + hash aggregate |
| Unresolved overdue IDs, deadline order, LIMIT 50 | 0.027 ms | Partial deadline index scan |

These are representative query fragments, not total endpoint latency or all SQL issued by the application. The deadline plan omits the worker's locking/write effects. Sequential scans are appropriate for these small broad aggregations; there is no evidence here to justify adding indexes merely to eliminate them.

## Bundle and bottlenecks

Measured from the served production assets: main JS approximately **713 KB minified / 221 KB gzip**, dashboard/chart chunk approximately **454 KB / 127 KB gzip** (decimal KB). Exact filenames/byte counts are in the evidence. Gzip values are locally calculated potential sizes; the current Nginx configuration does **not** enable gzip, so these are not observed compressed network transfers.

The largest clear optimization opportunity is static transfer/parse cost, especially off localhost. Evaluate static-only compression and dependency/route splitting with before/after browser evidence. Keep the build's large-chunk warning visible. At larger data volumes, measure search, report aggregation, deep offset pages, and scheduled batch lag before changing SQL/indexes. No N+1 relationship traversal was found in the reviewed scalar/explicit-projection paths, but this is not a query-count proof for every endpoint.

## Reproduce

Build the images and start the [isolated review Compose override](../../infrastructure/compose.review.yaml) as described in [operations](../deployment/OPERATIONS.md). Set `PERF_PORT=18080` and run `node scripts/performance.mjs`; run `node scripts/browser-performance.mjs` after installing the pinned frontend Playwright browsers. Keep rate limits enabled and do not repeatedly create sessions inside a quota window. Raw logs/samples go to ignored `.runtime`; inspect them before updating published evidence.

The [hosting recommendation](../deployment/HOSTING_COMPARISON.md) uses resource headroom, not a claim that these workstation latencies will transfer to a small cloud VM.
