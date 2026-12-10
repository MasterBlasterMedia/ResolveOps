# Deployment and recovery

## Local operation

Run `docker compose up --build -d` from the repository root. Use `docker compose ps`, `docker compose logs -f backend`, and `scripts/health.ps1` to inspect it. Stop with `docker compose down`. Rebuild after code changes with `docker compose up --build -d`.

The local application listens only on `127.0.0.1:8080`. PostgreSQL and Redis are accessible only inside the data network. The backend joins data and web networks; the frontend joins only web. Nginx serves the compiled SPA and proxies same-origin API calls. Deep SPA routes fall back to index.html. Actuator is not proxied.

Local database credentials are generated once in the `database-secret` volume. The database data volume persists separately. Preserve both for ordinary operation. Redis is intentionally ephemeral: a Redis restart signs users out and clears caches/rate counters; PostgreSQL retains business records.

## Production configuration

`compose.production.yaml` is a standalone Compose file, not an overlay. It requires `POSTGRES_PASSWORD`, `ADMIN_EMAIL`, and `ADMIN_PASSWORD`. It defaults to `SEED_ENABLED=false`, `DEMO_ENABLED=false`, and secure cookies. For a separate recruiter-only deployment set both demo and seed true and keep the dataset synthetic.

```sh
docker compose -f compose.production.yaml up --build -d
```

An operator-managed HTTPS proxy must forward to the loopback frontend port. Configure valid TLS, HSTS at the TLS terminator, secure secret storage, access logs/retention, backup retention, and monitoring. Do not expose the private data network. The supplied production file bounds container memory and uses read-only application filesystems, dropped capabilities, non-root application users, and restart policies. Its syntax is validated locally; a public TLS deployment has not been provisioned or verified.

Never point the demo role at confidential organizational data. This application is single-organization, not a tenant-isolated SaaS. The public demo grants read access to synthetic operational records. It has no write privileges, no email delivery, expiring Redis sessions, edge request quotas, and bounded responses. Expired reset tokens and notifications older than 90 days are cleaned by the scheduled worker.

## Backup

Windows: `./scripts/backup.ps1`. Linux/macOS: `sh scripts/backup.sh`. Both create `.runtime/resolveops-backup.dump`, a PostgreSQL custom-format dump. Windows uses container copy to avoid PowerShell binary stream corruption. Encrypt and move backups to operator-managed storage; `.runtime` is ignored by Git.

Verify restoration with `./scripts/restore-verification.ps1` or `sh scripts/restore-verification.sh`. These restore into a separate uniquely named database, query restored records, and delete only that disposable verification database. They do not overwrite the live database.

For actual disaster recovery: stop application writes, provision a fresh PostgreSQL 18 database, restore with `pg_restore --no-owner --exit-on-error`, supply the correct application database credentials, start the matching application release, verify Flyway and health, and exercise login/read/write workflows before reopening access. Recovery of a live production deployment is an operator task requiring a maintenance plan.

## Reset synthetic data

`./scripts/reset-demo.ps1 -ConfirmReset` explicitly removes this project's Compose volumes and rebuilds the demo. Back up first. This loses all local changes, including test-created records and local accounts; the environment-configured admin is recreated. On other platforms use `docker compose down --volumes` only after confirming the selected project is the disposable demo, then start again.

## Release policy

No remote repository, public demo, registry image, or paid service is created by local setup. The workflow publishes only after an explicitly created version tag passes all jobs and enters the `release` GitHub environment. Configure required reviewers and branch protection before use. Do not enable publishing until the owner approves repository publication, scans are clean, and environment-specific operational gates are met.
