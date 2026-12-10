package com.masterblastermedia.resolveops.incident;

import com.masterblastermedia.resolveops.audit.AuditService;
import com.masterblastermedia.resolveops.notification.NotificationService;
import com.masterblastermedia.resolveops.security.CurrentUser;
import com.masterblastermedia.resolveops.shared.*;
import com.masterblastermedia.resolveops.ticket.Priority;
import com.masterblastermedia.resolveops.user.Role;
import jakarta.validation.constraints.*;
import java.util.*;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class IncidentService {
  private final JdbcTemplate jdbc;
  private final CurrentUser current;
  private final AuditService audit;
  private final NotificationService notifications;
  private final DirectoryValidation directory;

  public IncidentService(
      JdbcTemplate jdbc,
      CurrentUser current,
      AuditService audit,
      NotificationService notifications,
      DirectoryValidation directory) {
    this.jdbc = jdbc;
    this.current = current;
    this.audit = audit;
    this.notifications = notifications;
    this.directory = directory;
  }

  public enum Status {
    INVESTIGATING,
    IDENTIFIED,
    MONITORING,
    RESOLVED
  }

  public record Input(
      @NotBlank @Size(max = 180) String title,
      @NotBlank @Size(max = 10000) String description,
      @NotNull Priority severity,
      @NotNull Status status,
      @Positive long ownerId,
      @NotBlank @Size(max = 500) String affectedSystems,
      @Size(max = 10000) String resolution,
      @Size(max = 10000) String rootCause,
      @Size(max = 10000) String review,
      @Min(0) long version) {}

  private void read() {
    if (current.get().getRole() != Role.DEMO) current.requireStaff();
  }

  public PageResponse<Map<String, Object>> list(String search, int page, int size) {
    read();
    PageResponse.validate(page, size);
    if (search.length() > 180) throw BusinessException.invalid("Search is too long");
    String term = "%" + search.replace("!", "!!").replace("%", "!%").replace("_", "!_") + "%";
    return new PageResponse<>(
        jdbc.queryForList(
            "SELECT i.*,u.display_name AS owner_name FROM incidents i JOIN users u ON"
                + " u.id=i.owner_id WHERE i.title ILIKE ? ESCAPE '!' ORDER BY i.created_at DESC"
                + " LIMIT ? OFFSET ?",
            term,
            size,
            page * size),
        jdbc.queryForObject(
            "SELECT count(*) FROM incidents WHERE title ILIKE ? ESCAPE '!'", Long.class, term),
        page,
        size);
  }

  public Map<String, Object> get(long id) {
    read();
    return jdbc.queryForList("SELECT * FROM incidents WHERE id=?", id).stream()
        .findFirst()
        .orElseThrow(BusinessException::notFound);
  }

  @Transactional
  public Map<String, Object> save(Long id, Input input) {
    current.requireStaff();
    directory.activeUser(input.ownerId(), true);
    if (input.status() == Status.RESOLVED
        && (input.resolution() == null
            || input.resolution().isBlank()
            || input.rootCause() == null
            || input.rootCause().isBlank()))
      throw BusinessException.invalid("Resolution and root cause are required");
    if (id == null) {
      if (input.status() != Status.INVESTIGATING)
        throw BusinessException.invalid("New incidents start in investigating");
      id =
          jdbc.queryForObject(
              "INSERT INTO incidents(title,description,severity,status,owner_id,affected_systems)"
                  + " VALUES (?,?,?,?,?,?) RETURNING id",
              Long.class,
              input.title(),
              input.description(),
              input.severity().name(),
              input.status().name(),
              input.ownerId(),
              input.affectedSystems());
    } else {
      var old = get(id);
      Status previous = Status.valueOf(old.get("status").toString());
      if (previous != input.status() && input.status().ordinal() != previous.ordinal() + 1)
        throw BusinessException.conflict(
            "Incident stages progress from investigating to identified, monitoring, then resolved");
      directory.changed(
          jdbc.update(
              "UPDATE incidents SET"
                  + " title=?,description=?,severity=?,status=?,owner_id=?,affected_systems=?,resolution=?,root_cause=?,review=?,resolved_at=CASE"
                  + " WHEN ?='RESOLVED' THEN coalesce(resolved_at,now()) ELSE null"
                  + " END,version=version+1,updated_at=now() WHERE id=? AND version=?",
              input.title(),
              input.description(),
              input.severity().name(),
              input.status().name(),
              input.ownerId(),
              input.affectedSystems(),
              Objects.toString(input.resolution(), ""),
              Objects.toString(input.rootCause(), ""),
              Objects.toString(input.review(), ""),
              input.status().name(),
              id,
              input.version()));
    }
    audit.record(
        current.get().getId(),
        "incident",
        id,
        "SAVED",
        "Stage: " + input.status() + "; severity: " + input.severity());
    return get(id);
  }

  @Transactional
  public void escalate(long id, long version) {
    current.requireStaff();
    get(id);
    directory.changed(
        jdbc.update(
            "UPDATE incidents SET"
                + " escalated=true,severity='CRITICAL',version=version+1,updated_at=now() WHERE"
                + " id=? AND version=? AND status<>'RESOLVED'",
            id,
            version));
    audit.record(
        current.get().getId(),
        "incident",
        id,
        "ESCALATED",
        "Critical incident; manager response required");
    jdbc.queryForList(
            "SELECT id FROM users WHERE active AND role IN ('ADMIN','MANAGER')", Long.class)
        .forEach(
            manager ->
                notifications.send(
                    manager,
                    "Incident escalated",
                    "INC-" + id,
                    "/incidents",
                    "incident:" + id + ":" + version + ":" + manager));
  }

  @Transactional
  public void link(long id, long ticketId, long ticketVersion) {
    current.requireStaff();
    get(id);
    directory.changed(
        jdbc.update(
            "UPDATE tickets SET incident_id=?,version=version+1,updated_at=now() WHERE id=? AND"
                + " version=?",
            id,
            ticketId,
            ticketVersion));
    audit.record(current.get().getId(), "incident", id, "TICKET_LINKED", "Ticket " + ticketId);
    audit.record(current.get().getId(), "ticket", ticketId, "INCIDENT_LINKED", "Incident " + id);
  }

  public Map<String, Object> timeline(long id) {
    get(id);
    return Map.of(
        "events",
        jdbc.queryForList(
            "SELECT action,detail,created_at FROM audit_events WHERE resource_type='incident' AND"
                + " resource_id=? ORDER BY created_at DESC LIMIT 200",
            id),
        "tickets",
        jdbc.queryForList(
            "SELECT id,title,status,priority FROM tickets WHERE incident_id=? LIMIT 100", id));
  }
}
