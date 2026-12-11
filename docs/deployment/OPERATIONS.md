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

The current [release review](../qa/FINAL_RELEASE_REVIEW.md) supersedes the initial baseline report for executed checks. Both backup script variants were executed: PowerShell on Windows and shell scripts inside a Linux Docker CLI container. This does not prove operation on every Linux host or a public TLS deployment.

To reproduce the isolated drill after building local images:

```sh
docker compose -p resolveops-review-clean --env-file .env.example -f compose.yaml -f infrastructure/compose.review.yaml up --no-build -d --wait
```

This uses separate volumes and binds only `127.0.0.1:18080`. On PowerShell run `./scripts/recovery-check.ps1`; it stops only this named review project's PostgreSQL, verifies a sanitized 503 and recovery, then restarts Java/Redis and checks session expiry plus ticket persistence. The script never overwrites live business data. Remove only that disposable project when finished using the same `-p`, `--env-file`, and `-f` arguments with `down --volumes`.

The default application disables forwarded-header interpretation; Compose explicitly enables it behind private Nginx. Nginx clears `Forwarded` and overwrites forwarded host/port/protocol/client-IP headers. An outer public TLS proxy needs separately allowlisted real-IP and HTTPS-scheme handling. Do not trust arbitrary incoming forwarded headers or directly expose the backend port.

Frontend builds link to the published `MasterBlasterMedia/ResolveOps` repository by default. Forks can override `VITE_REPOSITORY_URL` as a Docker build argument. Technical docs and third-party notices are generated from tracked files by `scripts/prepare-portfolio.mjs` during dev/build.

The local no-cache image-layer build passed with the Maven download cache retained. It is not an air-gapped build or a second empty dependency-cache download. Pinned Alpine package availability still depends on upstream repositories.

No remote repository, public demo, registry image, or paid service is created by local setup. The workflow publishes only after an explicitly created version tag passes all jobs and enters the `release` GitHub environment. The published repository has owner review on `release` (administrator bypass disabled) and main-branch history protection against deletion/force pushes. Source publication is approved. Keep release tags local until scans and the documented binary-distribution gates pass; public hosting also requires environment-specific operational validation.
