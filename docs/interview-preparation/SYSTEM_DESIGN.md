# System design discussion

The current system is a modular monolith: one Java deployment, one relational authority, one Redis instance, and static frontend delivery. Domain separation exists in code without introducing cross-service network failures or distributed transactions.

For a larger organization, first identify the pressure: more concurrent requests, more historical data, slower reports, stronger availability requirements, or a need for organizational isolation. Each problem suggests a different change. Horizontal application replicas can share Redis sessions and PostgreSQL, but scheduled work and cache invalidation must remain coordinated.

The database already protects scheduled claims with row locks and unique notification keys. If notifications require external email or durable push delivery, use a transactional outbox and an independently retryable dispatcher. Sending email inside a database transaction would create long locks and still could not atomically commit the external side effect.

Multi-tenancy would require tenant identity on every business record, query scope, unique constraint, cache key, export, and event. The current demo is read-only shared synthetic data, not writable tenant isolation. Do not claim that a workspace selector alone would provide tenant security.

High availability requires managed database failover/backups, Redis availability or accepted session loss, multiple application instances, load balancing, health-based routing, and operational alerts. Define recovery point and recovery time objectives before choosing infrastructure. Those production services are not provisioned by the portfolio.

For observability, correlation IDs link requests to failures, Actuator exposes restricted health, and business audit events explain changes. Production would add structured centralized logs, traces, metrics, dashboards, and alert ownership. Audit logs and performance logs solve different problems and have different retention/security requirements.
