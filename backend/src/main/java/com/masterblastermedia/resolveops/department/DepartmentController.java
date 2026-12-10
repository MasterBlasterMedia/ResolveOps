package com.masterblastermedia.resolveops.department;

import com.masterblastermedia.resolveops.audit.AuditService;
import com.masterblastermedia.resolveops.security.CurrentUser;
import com.masterblastermedia.resolveops.shared.*;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import java.util.*;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/departments")
public class DepartmentController {
  private final JdbcTemplate jdbc;
  private final CurrentUser current;
  private final AuditService audit;
  private final DirectoryValidation directory;

  public DepartmentController(
      JdbcTemplate jdbc, CurrentUser current, AuditService audit, DirectoryValidation directory) {
    this.jdbc = jdbc;
    this.current = current;
    this.audit = audit;
    this.directory = directory;
  }

  @GetMapping
  List<Map<String, Object>> list() {
    current.get();
    return jdbc.queryForList(
        "SELECT d.*,u.display_name AS manager_name,(SELECT count(*) FROM users e WHERE"
            + " e.department_id=d.id) AS employee_count FROM departments d LEFT JOIN users u ON"
            + " u.id=d.manager_id ORDER BY d.name LIMIT 100");
  }

  public record Input(
      @NotBlank @Size(max = 100) String name,
      Long managerId,
      @NotBlank @Size(max = 100) String supportTeam) {}

  @PostMapping
  @ResponseStatus(HttpStatus.CREATED)
  @Transactional
  Map<String, Long> create(@Valid @RequestBody Input input) {
    current.requireAdmin();
    directory.activeUser(input.managerId(), true);
    long id =
        jdbc.queryForObject(
            "INSERT INTO departments(name,manager_id,support_team) VALUES (?,?,?) RETURNING id",
            Long.class,
            input.name(),
            input.managerId(),
            input.supportTeam());
    audit.record(current.get().getId(), "department", id, "CREATED", input.name());
    return Map.of("id", id);
  }

  @PutMapping("/{id}")
  @Transactional
  void update(@PathVariable long id, @Valid @RequestBody Input input) {
    current.requireAdmin();
    directory.activeUser(input.managerId(), true);
    directory.changed(
        jdbc.update(
            "UPDATE departments SET name=?,manager_id=?,support_team=? WHERE id=?",
            input.name(),
            input.managerId(),
            input.supportTeam(),
            id));
    audit.record(current.get().getId(), "department", id, "UPDATED", input.name());
  }
}
