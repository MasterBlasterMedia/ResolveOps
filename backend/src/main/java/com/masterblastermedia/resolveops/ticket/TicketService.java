package com.masterblastermedia.resolveops.ticket;

import static com.masterblastermedia.resolveops.ticket.TicketDtos.*;

import com.masterblastermedia.resolveops.audit.AuditService;
import com.masterblastermedia.resolveops.notification.NotificationService;
import com.masterblastermedia.resolveops.security.CurrentUser;
import com.masterblastermedia.resolveops.shared.*;
import com.masterblastermedia.resolveops.user.*;
import java.time.Instant;
import java.util.*;
import org.springframework.data.domain.*;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class TicketService {
  private final TicketRepository tickets;
  private final UserRepository users;
  private final CurrentUser current;
  private final SlaService sla;
  private final AuditService audit;
  private final NotificationService notifications;
  private final JdbcTemplate jdbc;

  public TicketService(
      TicketRepository tickets,
      UserRepository users,
      CurrentUser current,
      SlaService sla,
      AuditService audit,
      NotificationService notifications,
      JdbcTemplate jdbc) {
    this.tickets = tickets;
    this.users = users;
    this.current = current;
    this.sla = sla;
    this.audit = audit;
    this.notifications = notifications;
    this.jdbc = jdbc;
  }

  @Transactional(readOnly = true)
  public PageResponse<View> list(
      String search,
      TicketStatus status,
      Priority priority,
      boolean mine,
      int page,
      int size,
      String sort) {
    PageResponse.validate(page, size);
    if (search.length() > 180) throw BusinessException.invalid("Search is too long");
    var actor = current.get();
    String field =
        switch (sort) {
          case "title" -> "title";
          case "deadline" -> "resolutionDueAt";
          default -> "createdAt";
        };
    Specification<Ticket> spec =
        (root, query, cb) -> {
          var predicates = new ArrayList<jakarta.persistence.criteria.Predicate>();
          if (actor.getRole() == Role.EMPLOYEE)
            predicates.add(cb.equal(root.get("requesterId"), actor.getId()));
          if (mine) predicates.add(cb.equal(root.get("assigneeId"), actor.getId()));
          if (status != null) predicates.add(cb.equal(root.get("status"), status));
          if (priority != null) predicates.add(cb.equal(root.get("priority"), priority));
          if (!search.isBlank())
            predicates.add(
                cb.like(
                    cb.lower(root.get("title")),
                    "%"
                        + search
                            .toLowerCase(Locale.ROOT)
                            .replace("\\", "\\\\")
                            .replace("%", "\\%")
                            .replace("_", "\\_")
                        + "%",
                    '\\'));
          return cb.and(predicates.toArray(jakarta.persistence.criteria.Predicate[]::new));
        };
    var result =
        tickets.findAll(
            spec,
            PageRequest.of(
                page,
                size,
                Sort.by(field.equals("createdAt") ? Sort.Direction.DESC : Sort.Direction.ASC, field)
                    .and(Sort.by("id"))));
    return new PageResponse<>(
        result.stream().map(View::from).toList(), result.getTotalElements(), page, size);
  }

  @Transactional(readOnly = true)
  public View get(long id) {
    return View.from(authorized(id));
  }

  private Ticket authorized(long id) {
    var actor = current.get();
    var ticket = tickets.findById(id).orElseThrow(BusinessException::notFound);
    if (actor.getRole() == Role.EMPLOYEE && !ticket.getRequesterId().equals(actor.getId()))
      throw BusinessException.notFound();
    return ticket;
  }

  @Transactional
  public View create(Create input) {
    current.requireWriter();
    var actor = current.get();
    if (actor.getDepartmentId() == null)
      throw BusinessException.invalid("Your account needs a department");
    if (input.assetId() != null) {
      var count =
          jdbc.queryForObject(
              "SELECT count(*) FROM assets WHERE id=? AND (? OR assigned_user_id=?)",
              Long.class,
              input.assetId(),
              actor.getRole().staff(),
              actor.getId());
      if (count == null || count == 0) throw BusinessException.notFound();
    }
    var now = Instant.now();
    var deadlines = sla.calculate(input.priority(), now);
    var t = new Ticket();
    t.setTitle(input.title().trim());
    t.setDescription(input.description());
    t.setCategory(input.category());
    t.setPriority(input.priority());
    t.setStatus(TicketStatus.OPEN);
    t.setRequesterId(actor.getId());
    t.setDepartmentId(actor.getDepartmentId());
    t.setAssetId(input.assetId());
    t.setResponseDueAt(deadlines.response());
    t.setResolutionDueAt(deadlines.resolution());
    t.setResolution("");
    t.setCreatedAt(now);
    t.setUpdatedAt(now);
    tickets.saveAndFlush(t);
    audit.record(actor.getId(), "ticket", t.getId(), "CREATED", t.getTitle());
    return View.from(t);
  }

  @Transactional
  public View update(long id, Update input) {
    current.requireWriter();
    var actor = current.get();
    var t = authorized(id);
    if (t.getVersion() != input.version())
      throw BusinessException.conflict("Ticket changed. Refresh before saving.");
    if (actor.getRole() == Role.EMPLOYEE) {
      if (input.priority() != t.getPriority()
          || !Objects.equals(input.assigneeId(), t.getAssigneeId()))
        throw new AccessDeniedException("Only staff may prioritize or assign tickets");
      if (input.status() != t.getStatus()
          && input.status() != TicketStatus.REOPENED
          && input.status() != TicketStatus.CLOSED)
        throw new AccessDeniedException("Only staff may perform this transition");
      if (!Objects.equals(input.resolution() == null ? "" : input.resolution(), t.getResolution()))
        throw new AccessDeniedException("Only staff may edit resolution details");
    }
    TicketWorkflow.validate(
        t.getStatus(), input.status(), input.resolution(), t.getResolvedAt(), Instant.now());
    if (input.assigneeId() != null)
      users
          .findById(input.assigneeId())
          .filter(UserAccount::isActive)
          .filter(u -> u.getRole().staff())
          .orElseThrow(() -> BusinessException.invalid("Assignee must be active support staff"));
    if (input.status() == TicketStatus.ASSIGNED && input.assigneeId() == null)
      throw BusinessException.invalid("Assigned tickets require an assignee");
    String change = "Status " + t.getStatus() + " → " + input.status();
    var previousAssignee = t.getAssigneeId();
    var now = Instant.now();
    if (input.priority() != t.getPriority()
        || input.status() == TicketStatus.REOPENED && t.getStatus() != TicketStatus.REOPENED) {
      var deadlines = sla.calculate(input.priority(), now);
      t.setResponseDueAt(deadlines.response());
      t.setResolutionDueAt(deadlines.resolution());
      t.setEscalated(false);
    }
    if (input.status() == TicketStatus.REOPENED && t.getStatus() != TicketStatus.REOPENED) {
      t.setResolvedAt(null);
      t.setRespondedAt(null);
    }
    if (input.status() == TicketStatus.RESOLVED && t.getStatus() != TicketStatus.RESOLVED)
      t.setResolvedAt(now);
    if (actor.getRole().staff() && t.getRespondedAt() == null) t.setRespondedAt(now);
    t.setTitle(input.title().trim());
    t.setDescription(input.description());
    t.setCategory(input.category());
    t.setPriority(input.priority());
    t.setStatus(input.status());
    t.setAssigneeId(input.assigneeId());
    t.setResolution(input.resolution() == null ? "" : input.resolution());
    t.setUpdatedAt(now);
    tickets.saveAndFlush(t);
    audit.record(actor.getId(), "ticket", id, "UPDATED", change);
    notifications.send(
        t.getRequesterId(),
        "Ticket updated",
        t.getTitle() + ": " + input.status(),
        "/tickets/" + id,
        "ticket:" + id + ":" + t.getVersion() + ":status");
    if (!Objects.equals(previousAssignee, t.getAssigneeId()))
      notifications.send(
          t.getAssigneeId(),
          "New assignment",
          t.getTitle(),
          "/tickets/" + id,
          "ticket:" + id + ":" + t.getVersion() + ":assign");
    return View.from(t);
  }

  @Transactional
  public View escalate(long id, long version) {
    current.requireStaff();
    var t = authorized(id);
    if (t.getVersion() != version) throw BusinessException.conflict("Ticket changed");
    if (t.getStatus() == TicketStatus.RESOLVED || t.getStatus() == TicketStatus.CLOSED)
      throw BusinessException.conflict("Resolved tickets must be reopened before escalation");
    if (!t.getEscalated()) {
      t.setEscalated(true);
      t.setUpdatedAt(Instant.now());
      tickets.saveAndFlush(t);
      audit.record(current.get().getId(), "ticket", id, "ESCALATED", "Manual escalation");
      jdbc.queryForList(
              "SELECT id FROM users WHERE role IN ('ADMIN','MANAGER') AND active", Long.class)
          .forEach(
              manager ->
                  notifications.send(
                      manager,
                      "Ticket escalated",
                      t.getTitle(),
                      "/tickets/" + id,
                      "escalate:" + id + ":" + t.getVersion() + ":" + manager));
    }
    return View.from(t);
  }

  public record CommentView(
      long id, String author, String body, boolean internal, Instant createdAt) {}

  @Transactional(readOnly = true)
  public List<CommentView> comments(long id) {
    authorized(id);
    return jdbc.query(
        "SELECT c.*,u.display_name FROM ticket_comments c JOIN users u ON u.id=c.author_id WHERE"
            + " ticket_id=? AND (? OR NOT internal) ORDER BY created_at LIMIT 500",
        (rs, n) ->
            new CommentView(
                rs.getLong("id"),
                rs.getString("display_name"),
                rs.getString("body"),
                rs.getBoolean("internal"),
                rs.getTimestamp("created_at").toInstant()),
        id,
        current.get().getRole().staff());
  }

  @Transactional
  public void comment(long id, Comment input) {
    current.requireWriter();
    var t = authorized(id);
    var actor = current.get();
    if (input.internal()) current.requireStaff();
    Long commentId =
        jdbc.queryForObject(
            "INSERT INTO ticket_comments(ticket_id,author_id,body,internal) VALUES (?,?,?,?)"
                + " RETURNING id",
            Long.class,
            id,
            actor.getId(),
            input.body(),
            input.internal());
    if (actor.getRole().staff() && t.getRespondedAt() == null && !input.internal()) {
      t.setRespondedAt(Instant.now());
      tickets.save(t);
    }
    audit.record(
        actor.getId(),
        "ticket",
        id,
        input.internal() ? "INTERNAL_NOTE" : "COMMENT",
        "Comment added");
    if (!input.internal())
      notifications.send(
          t.getRequesterId(),
          "New ticket comment",
          t.getTitle(),
          "/tickets/" + id,
          "comment:" + commentId + ":requester");
    if (!Objects.equals(t.getRequesterId(), t.getAssigneeId()))
      notifications.send(
          t.getAssigneeId(),
          "New ticket comment",
          t.getTitle(),
          "/tickets/" + id,
          "comment:" + commentId + ":assignee");
  }

  @Transactional(readOnly = true)
  public List<Map<String, Object>> history(long id) {
    authorized(id);
    return jdbc.queryForList(
        "SELECT action,detail,created_at FROM audit_events WHERE resource_type='ticket' AND"
            + " resource_id=? AND (? OR action<>'INTERNAL_NOTE') ORDER BY created_at DESC LIMIT"
            + " 200",
        id,
        current.get().getRole().staff());
  }
}
