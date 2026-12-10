# Docker and deployment

[compose.yaml](../../compose.yaml) defines PostgreSQL, Redis, backend, frontend, and a one-shot local secret initializer. Named volumes preserve the database and generated local credential. The application is exposed on loopback port 8080; database and Redis ports are never published.

Docker DNS resolves service names such as `postgres` and `redis` within their shared network. Inside the backend container, `localhost` is the backend container itself, not the database or host computer. Nginx resolves `backend:8081` across the web network.

The [backend Dockerfile](../../backend/Dockerfile) compiles in a Maven/JDK stage and copies only the executable jar to a smaller Java runtime. The [frontend Dockerfile](../../frontend/Dockerfile) builds with Node and serves static assets from Nginx. Runtime processes are non-root, have read-only filesystems and temporary writable directories, and drop Linux capabilities.

Images are pinned by digest. Security package updates are explicitly versioned. A pinned image is reproducible but can still become vulnerable; scanning and deliberate updates are essential. CI scans the built artifact, not merely the Dockerfile.

Health checks show whether a process and dependencies are available. They are not full business acceptance tests. Compose startup ordering waits for dependencies, while browser and integration tests verify workflows. The [operations guide](../deployment/OPERATIONS.md) explains production TLS requirements and backup/restore drills.

GitHub Actions runs validation before release publishing. The `release` environment should require an owner review. No public repository, infrastructure, or registry publication has been performed as part of local construction. Explain that distinction when demonstrating the project.

## Reviewed implementation checkpoint

The release review executed uncached image layers, empty-volume seeding, restart/persistence, PostgreSQL outage recovery, and both backup script variants. Linux scripts ran in a Linux Docker CLI container on Docker Desktop, not on a separately provisioned Linux VPS. TLS hosting remains unverified. See [Executed deployment evidence](../qa/FINAL_RELEASE_REVIEW.md) and the [current release review](../qa/FINAL_RELEASE_REVIEW.md).
