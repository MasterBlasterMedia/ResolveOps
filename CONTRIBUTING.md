# Contributing

Start with the README, architecture decisions, permissions matrix, and phase log. Use a feature branch and Conventional Commits (`feat:`, `fix:`, `test:`, `docs:`, `chore:`).

Keep changes within a business domain. Use validated request DTOs, explicit authorization, and transactions around related writes. Never return a JPA entity from a controller. Add a new Flyway migration; do not edit a migration already applied to shared environments.

Run `./mvnw clean verify` from `backend` (`mvnw.cmd` on Windows), frontend type checking, lint, unit tests and build. Run Playwright for changed workflows. Testcontainers must use disposable databases, never your real service data. Do not disable tests to make a change pass.

Format Java with Google Java Format 1.33.0 and frontend source with the pinned Prettier dependency. Keep secrets in ignored local environment files. Review staged files before committing. Screenshots must use synthetic records.

PRs should describe the user-visible problem, resulting behavior, relevant design trade-offs, executed validation, and remaining limitations. Clearly distinguish new tests from tests actually executed. Release tags and publication require owner approval.
