# Third-party license review

Reviewed December 10, 2026 against the installed lockfile, packaged release-candidate JAR, and rebuilt runtime image package metadata. The existing [MIT license](../../LICENSE) is retained for original ResolveOps source and documentation. It does not relicense dependencies, OS packages, upstream artwork, or trademarks.

## Verified inventories

- [123 packaged Java libraries](BACKEND_LICENSES.csv): all licenses resolved from Maven POMs (including parent inheritance) or the embedded Spring Boot jarmode tools license. Reproduce with [license-inventory.ps1](../../scripts/license-inventory.ps1) after Maven verify.
- [387 locked npm packages](FRONTEND_LICENSES.json): 131 runtime and 256 development entries, all with a declared license. The root application is excluded. Reproduce with [license-inventory.mjs](../../scripts/license-inventory.mjs) after npm ci.
- [Frontend attribution notices](FRONTEND_NOTICES.txt): original top-level LICENSE/NOTICE/COPYING files from installed runtime packages, served at `/project-docs/THIRD_PARTY_NOTICES.txt`. Entries lacking a top-level notice explicitly say so.
- [Runtime image inventory](CONTAINER_LICENSES.json): OS and Java package license declarations extracted from Trivy image analysis. Identifiers are metadata, not a legal compatibility certification or proof that every required notice is packaged.

The frontend inventory was refreshed after the publication build fix to Nginx `1.30.9-r0` (18 packages; 294 entries across all images). Recorded digests identify the inspected local snapshots; rebuilding documentation changes an image digest without necessarily changing its dependency set. Capture fresh release SBOMs for the exact distributed images.

The pinned React, MUI, Emotion, TanStack Query, React Hook Form, Recharts, and Zod metadata declares permissive licenses. Development tools retain their own terms even though they are absent from runtime images. Preserve required attribution when redistributing dependencies.

The Java inventory includes Apache-2.0, MIT, BSD/EDL, and components offering EPL or other alternatives. Hibernate ORM in this release is 7.x, whose upstream license is Apache-2.0; do not apply older ORM licensing assumptions. [Hibernate license policy](https://hibernate.org/community/license/).

## Distribution considerations

AspectJ, Jakarta APIs, and Logback require review of their recorded EPL/alternative terms when distributing binaries. Retain notices and provide appropriate corresponding source for the exact redistributed versions; the executable JAR is not “MIT only.” The inventory records exact coordinates and metadata links. [Eclipse EPL FAQ](https://www.eclipse.org/legal/epl-2.0/faq/).

Redis 8 offers RSALv2, SSPLv1, or AGPLv3; it is **not BSD-licensed Redis 7.2**. ResolveOps connects to an unmodified server in a separate container. Before distributing derived Redis images or providing commercial managed services, select and satisfy the applicable notices, source requirements, and other upstream terms. [Redis licenses](https://redis.io/legal/licenses/).

Base images also include GPL/LGPL components, including BusyBox and the OpenJDK runtime. The PostgreSQL entrypoint adaptation replaces `gosu` with packaged `su-exec` in [postgres.Dockerfile](../../infrastructure/docker/postgres.Dockerfile). Preserve upstream provenance and notices.

## Release distinction

The public **source repository** contains original code, dependency descriptors, build recipes, attribution inventories, and synthetic screenshots. Dependency binaries, node_modules, Maven output, backups, and runtime images are not committed. The original source remains MIT licensed.

Public **GHCR binary distribution** is a separate release gate: preserve JAR and OS notices, record image digests/SBOMs and exact corresponding-source locations, review selectable-license choices, and confirm obligations before enabling the protected publishing job. This is an engineering inventory and distribution checklist, not legal certification. No public images have been published.
