# Authentication, authorization, and sessions

Authentication answers “which account is this?” Authorization answers “may this account perform this action on this record?” [AuthenticationController](../../backend/src/main/java/com/masterblastermedia/resolveops/authentication/AuthenticationController.java) verifies a BCrypt password and establishes a Spring Security context. [CurrentUser](../../backend/src/main/java/com/masterblastermedia/resolveops/security/CurrentUser.java) resolves the current database account and rejects inactive or version-stale sessions.

The application uses Redis-backed server sessions with HttpOnly SameSite cookies. This supports server-side invalidation and avoids JavaScript-readable bearer tokens in local storage. CSRF is still necessary because browsers automatically attach cookies. The client first obtains a token from `/auth/csrf`, includes it in mutations, and refreshes it after login rotates the session.

Role checks are coarse-grained. Employees also need ownership checks: `TicketService.authorized` returns not-found for another employee’s ticket, and asset SQL includes assignment scope. Internal comments are filtered on the server. Hiding an edit button would not stop a direct HTTP request.

Password recovery uses a random token, a stored SHA-256 digest, an expiry, and atomic consumption. The token is a high-entropy secret, so a fast hash is appropriate for its digest; passwords need deliberately slow BCrypt because human passwords have much less entropy. A successful reset increments account version and invalidates existing access.

The read-only demo is a specific role, not a frontend flag. It cannot write tickets, mark shared notifications read, issue reset tokens, or access internal notes. It is suitable only for synthetic-data deployments. Each visitor has an independent session even though their view points to the same synthetic records.

Study [SecurityConfiguration](../../backend/src/main/java/com/masterblastermedia/resolveops/security/SecurityConfiguration.java), [RateLimiter](../../backend/src/main/java/com/masterblastermedia/resolveops/security/RateLimiter.java), the [permissions matrix](../security/THREAT_MODEL.md), and the negative cases in [PlatformIT](../../backend/src/test/java/com/masterblastermedia/resolveops/PlatformIT.java).

## Reviewed implementation checkpoint

Compose enables forwarded-header processing only behind private Nginx. Nginx overwrites X-Forwarded-For and clears Forwarded, so arbitrary visitor headers cannot select rate-limit identities. A public TLS terminator needs an explicit trusted-proxy design. See [Trusted proxy boundary](../../infrastructure/nginx/default.conf) and the [current release review](../qa/FINAL_RELEASE_REVIEW.md).
