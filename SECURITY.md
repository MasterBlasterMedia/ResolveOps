# Security policy

ResolveOps is a portfolio application under active development. Do not store employer, customer, or production credentials in the demo.

If the intended GitHub repository is published with private vulnerability reporting enabled, use its **Security → Report a vulnerability** interface. Do not post exploitable details, tokens, or personal data in a public issue. Until publication, report findings privately to the repository owner.

Include the affected commit, route, role, minimal synthetic reproduction, expected behavior, and impact. Never test against infrastructure you do not own or have permission to assess.

The owner should review dependency updates weekly, rerun image scans before releases, and rotate any accidentally exposed secret immediately. Removing a secret from the working tree does not remove it from Git history. See the threat model and engineering report for current limitations and verified checks.
