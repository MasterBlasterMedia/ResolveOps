package com.masterblastermedia.resolveops.authentication;

import com.masterblastermedia.resolveops.audit.AuditService;
import com.masterblastermedia.resolveops.security.*;
import com.masterblastermedia.resolveops.shared.*;
import com.masterblastermedia.resolveops.user.*;
import jakarta.servlet.http.*;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import java.nio.charset.StandardCharsets;
import java.security.*;
import java.util.*;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.*;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.context.SecurityContextRepository;
import org.springframework.security.web.csrf.*;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/auth")
public class AuthenticationController {
  private final UserRepository users;
  private final PasswordEncoder encoder;
  private final CurrentUser current;
  private final SecurityContextRepository contexts;
  private final RateLimiter limiter;
  private final JdbcTemplate jdbc;
  private final AuditService audit;
  private final boolean demoEnabled;
  private final String dummy;

  public AuthenticationController(
      UserRepository users,
      PasswordEncoder encoder,
      CurrentUser current,
      SecurityContextRepository contexts,
      RateLimiter limiter,
      JdbcTemplate jdbc,
      AuditService audit,
      @Value("${resolveops.demo-enabled}") boolean demoEnabled) {
    this.users = users;
    this.encoder = encoder;
    this.current = current;
    this.contexts = contexts;
    this.limiter = limiter;
    this.jdbc = jdbc;
    this.audit = audit;
    this.demoEnabled = demoEnabled;
    this.dummy = encoder.encode(UUID.randomUUID().toString());
  }

  public record SessionUser(
      long id, String email, String displayName, Role role, Long departmentId) {}

  public record Login(
      @NotBlank @Email @Size(max = 254) String email, @NotBlank @Size(max = 72) String password) {}

  public record ResetRequest(@Email @NotBlank String email) {}

  public record ResetPassword(
      @NotBlank String token, @Size(min = 14, max = 72) @NotBlank String password) {}

  @GetMapping("/csrf")
  Map<String, String> csrf(CsrfToken token) {
    return Map.of("token", token.getToken(), "headerName", token.getHeaderName());
  }

  @GetMapping("/me")
  SessionUser me() {
    return view(current.get());
  }

  @PostMapping("/login")
  SessionUser login(
      @Valid @RequestBody Login input, HttpServletRequest request, HttpServletResponse response) {
    limiter.check("login-ip:" + request.getRemoteAddr(), 30, 900);
    limiter.check("login-account:" + hash(input.email().toLowerCase(Locale.ROOT)), 10, 900);
    var candidate = users.findByEmailIgnoreCase(input.email());
    boolean matches =
        encoder.matches(
            input.password(), candidate.map(UserAccount::getPasswordHash).orElse(dummy));
    boolean valid =
        matches
            && candidate
                .filter(UserAccount::isActive)
                .filter(u -> u.getRole() != Role.DEMO)
                .isPresent();
    jdbc.update(
        "INSERT INTO login_activity(user_id,successful) VALUES (?,?)",
        candidate.map(UserAccount::getId).orElse(null),
        valid);
    if (!valid) throw new BusinessException(HttpStatus.UNAUTHORIZED, "Invalid email or password");
    return signIn(candidate.orElseThrow(), request, response);
  }

  @PostMapping("/demo")
  SessionUser demo(HttpServletRequest request, HttpServletResponse response) {
    if (!demoEnabled) throw BusinessException.notFound();
    limiter.check("demo:" + request.getRemoteAddr(), 30, 900);
    return signIn(
        users
            .findByEmailIgnoreCase("demo@resolveops.test")
            .filter(UserAccount::isActive)
            .orElseThrow(BusinessException::notFound),
        request,
        response);
  }

  @PostMapping("/password-reset/request")
  ResponseEntity<Void> requestReset(
      @Valid @RequestBody ResetRequest input, HttpServletRequest request) {
    limiter.check("reset:" + request.getRemoteAddr(), 5, 900);
    // No external mail in the portfolio deployment. Admins issue a single-use token after identity
    // verification.
    users
        .findByEmailIgnoreCase(input.email())
        .filter(UserAccount::isActive)
        .filter(u -> u.getRole() != Role.DEMO)
        .ifPresent(
            u ->
                audit.record(
                    null,
                    "user",
                    u.getId(),
                    "PASSWORD_RESET_REQUESTED",
                    "Identity verification required"));
    return ResponseEntity.accepted().build();
  }

  @PostMapping("/password-reset/issue/{userId}")
  @Transactional
  Map<String, String> issue(@PathVariable long userId) {
    current.requireAdmin();
    var target =
        users
            .findById(userId)
            .filter(u -> u.getRole() != Role.DEMO)
            .orElseThrow(BusinessException::notFound);
    byte[] bytes = new byte[32];
    new SecureRandom().nextBytes(bytes);
    String token = Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
    jdbc.update(
        "UPDATE password_reset_tokens SET used_at=now() WHERE user_id=? AND used_at IS NULL",
        userId);
    jdbc.update(
        "INSERT INTO password_reset_tokens(token_hash,user_id,expires_at) VALUES"
            + " (?,?,now()+interval '15 minutes')",
        hash(token),
        target.getId());
    audit.record(
        current.get().getId(), "user", userId, "RESET_TOKEN_ISSUED", "Token expires in 15 minutes");
    return Map.of("token", token);
  }

  @PostMapping("/password-reset/complete")
  @Transactional
  ResponseEntity<Void> reset(@Valid @RequestBody ResetPassword input, HttpServletRequest request) {
    limiter.check("reset-complete:" + request.getRemoteAddr(), 10, 900);
    var ids =
        jdbc.queryForList(
            "UPDATE password_reset_tokens SET used_at=now() WHERE token_hash=? AND used_at IS NULL"
                + " AND expires_at>now() RETURNING user_id",
            Long.class,
            hash(input.token()));
    if (ids.isEmpty()) throw BusinessException.invalid("Reset token is invalid or expired");
    jdbc.update(
        "UPDATE users SET password_hash=?,version=version+1,updated_at=now() WHERE id=?",
        encoder.encode(input.password()),
        ids.getFirst());
    audit.record(
        ids.getFirst(),
        "user",
        ids.getFirst(),
        "PASSWORD_RESET",
        "Password changed; existing sessions invalidated by credential version");
    return ResponseEntity.noContent().build();
  }

  private SessionUser signIn(
      UserAccount user, HttpServletRequest request, HttpServletResponse response) {
    if (request.getSession(false) != null) request.getSession().invalidate();
    request.getSession(true).setAttribute("accountVersion", user.getVersion());
    var auth =
        new UsernamePasswordAuthenticationToken(
            user.getEmail(),
            null,
            List.of(new SimpleGrantedAuthority("ROLE_" + user.getRole().name())));
    var context = SecurityContextHolder.createEmptyContext();
    context.setAuthentication(auth);
    SecurityContextHolder.setContext(context);
    contexts.saveContext(context, request, response);
    new HttpSessionCsrfTokenRepository().saveToken(null, request, response);
    return view(user);
  }

  private SessionUser view(UserAccount u) {
    return new SessionUser(
        u.getId(), u.getEmail(), u.getDisplayName(), u.getRole(), u.getDepartmentId());
  }

  private static String hash(String value) {
    try {
      return HexFormat.of()
          .formatHex(
              MessageDigest.getInstance("SHA-256").digest(value.getBytes(StandardCharsets.UTF_8)));
    } catch (NoSuchAlgorithmException e) {
      throw new IllegalStateException(e);
    }
  }
}
