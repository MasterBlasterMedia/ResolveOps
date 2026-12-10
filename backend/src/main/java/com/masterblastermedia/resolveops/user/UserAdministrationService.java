package com.masterblastermedia.resolveops.user;

import com.masterblastermedia.resolveops.audit.AuditService;
import com.masterblastermedia.resolveops.security.CurrentUser;
import com.masterblastermedia.resolveops.shared.*;
import jakarta.validation.constraints.*;
import java.util.*;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class UserAdministrationService {
  private final JdbcTemplate jdbc;
  private final CurrentUser current;
  private final AuditService audit;
  private final PasswordEncoder passwords;
  private final DirectoryValidation directory;

  public UserAdministrationService(
      JdbcTemplate jdbc,
      CurrentUser current,
      AuditService audit,
      PasswordEncoder passwords,
      DirectoryValidation directory) {
    this.jdbc = jdbc;
    this.current = current;
    this.audit = audit;
    this.passwords = passwords;
    this.directory = directory;
  }

  public record Input(
      @Email @NotBlank @Size(max = 254) String email,
      @NotBlank @Size(max = 120) String displayName,
      @NotNull Role role,
      @Positive long departmentId,
      boolean active,
      @Min(0) long version) {}

  public List<Map<String, Object>> directory() {
    current.get();
    return jdbc.queryForList(
        "SELECT id,display_name,role,department_id FROM users WHERE active AND role<>'DEMO' ORDER"
            + " BY display_name LIMIT 500");
  }

  public PageResponse<Map<String, Object>> list(int page, int size) {
    if (current.get().getRole() != Role.DEMO) current.requireManager();
    PageResponse.validate(page, size);
    return new PageResponse<>(
        jdbc.queryForList(
            "SELECT u.id,u.email,u.display_name,u.role,u.department_id,u.active,u.version,d.name AS"
                + " department_name FROM users u LEFT JOIN departments d ON d.id=u.department_id"
                + " WHERE role<>'DEMO' ORDER BY u.id LIMIT ? OFFSET ?",
            size,
            page * size),
        jdbc.queryForObject("SELECT count(*) FROM users WHERE role<>'DEMO'", Long.class),
        page,
        size);
  }

  @Transactional
  public long save(Long id, Input input) {
    current.requireAdmin();
    directory.department(input.departmentId());
    if (input.role() == Role.DEMO)
      throw BusinessException.invalid("Demo identity is managed by the application");
    if (id != null && id.equals(current.get().getId()))
      throw BusinessException.invalid("Use a second administrator to change your own account");
    if (id == null)
      id =
          jdbc.queryForObject(
              "INSERT INTO users(email,display_name,password_hash,role,department_id,active) VALUES"
                  + " (?,?,?,?,?,?) RETURNING id",
              Long.class,
              input.email().toLowerCase(Locale.ROOT),
              input.displayName(),
              passwords.encode(UUID.randomUUID().toString()),
              input.role().name(),
              input.departmentId(),
              input.active());
    else
      directory.changed(
          jdbc.update(
              "UPDATE users SET"
                  + " email=?,display_name=?,role=?,department_id=?,active=?,version=version+1,updated_at=now()"
                  + " WHERE id=? AND version=? AND role<>'DEMO'",
              input.email().toLowerCase(Locale.ROOT),
              input.displayName(),
              input.role().name(),
              input.departmentId(),
              input.active(),
              id,
              input.version()));
    audit.record(
        current.get().getId(),
        "user",
        id,
        "ACCOUNT_UPDATED",
        "Role " + input.role() + "; active " + input.active());
    return id;
  }
}
