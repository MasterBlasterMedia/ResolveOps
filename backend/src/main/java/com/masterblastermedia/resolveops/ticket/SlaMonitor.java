package com.masterblastermedia.resolveops.ticket;

import com.masterblastermedia.resolveops.audit.AuditService;
import com.masterblastermedia.resolveops.notification.NotificationService;
import java.util.*;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class SlaMonitor {
  private final JdbcTemplate jdbc;
  private final NotificationService notifications;
  private final AuditService audit;

  public SlaMonitor(JdbcTemplate jdbc, NotificationService notifications, AuditService audit) {
    this.jdbc = jdbc;
    this.notifications = notifications;
    this.audit = audit;
  }

  @Scheduled(fixedDelay = 60000)
  @Transactional
  public void evaluate() {
    var tickets =
        jdbc.queryForList(
            "SELECT t.id,t.title,t.requester_id,t.assignee_id,t.version FROM tickets t JOIN"
                + " sla_policies p ON p.priority=t.priority WHERE t.status NOT IN"
                + " ('RESOLVED','CLOSED') AND NOT t.escalated AND"
                + " (t.resolution_due_at<=now()+p.escalation_minutes*interval '1 minute' OR"
                + " (t.responded_at IS NULL AND t.response_due_at<=now())) ORDER BY"
                + " t.resolution_due_at LIMIT 100 FOR UPDATE OF t SKIP LOCKED");
    var managers =
        jdbc.queryForList(
            "SELECT id FROM users WHERE active AND role IN ('ADMIN','MANAGER')", Long.class);
    for (var ticket : tickets) {
      long id = ((Number) ticket.get("id")).longValue();
      jdbc.update(
          "UPDATE tickets SET escalated=true,version=version+1,updated_at=now() WHERE id=?", id);
      audit.record(null, "ticket", id, "SLA_ESCALATED", "SLA threshold reached");
      var recipients = new HashSet<>(managers);
      if (ticket.get("assignee_id") != null)
        recipients.add(((Number) ticket.get("assignee_id")).longValue());
      for (Long recipient : recipients)
        notifications.send(
            recipient,
            "SLA attention required",
            ticket.get("title").toString(),
            "/tickets/" + id,
            "sla:" + id + ":" + ticket.get("version") + ":" + recipient);
    }
    jdbc.queryForList(
            "SELECT id,asset_tag,assigned_user_id,warranty_expiration FROM assets WHERE"
                + " warranty_expiration BETWEEN current_date AND current_date+30 AND"
                + " status<>'RETIRED' AND assigned_user_id IS NOT NULL")
        .forEach(
            a ->
                notifications.send(
                    ((Number) a.get("assigned_user_id")).longValue(),
                    "Warranty expiring",
                    a.get("asset_tag").toString(),
                    "/assets",
                    "warranty:" + a.get("id") + ":" + a.get("warranty_expiration")));
    jdbc.update("DELETE FROM password_reset_tokens WHERE expires_at<now()-interval '1 day'");
    jdbc.update("DELETE FROM notifications WHERE created_at<now()-interval '90 days'");
  }
}
