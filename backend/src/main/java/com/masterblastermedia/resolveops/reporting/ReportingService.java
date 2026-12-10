package com.masterblastermedia.resolveops.reporting;

import com.masterblastermedia.resolveops.security.CurrentUser;
import com.masterblastermedia.resolveops.shared.BusinessException;
import com.masterblastermedia.resolveops.user.Role;
import java.sql.Timestamp;
import java.time.*;
import java.util.*;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class ReportingService {
  private final JdbcTemplate jdbc;
  private final CurrentUser current;

  public ReportingService(JdbcTemplate jdbc, CurrentUser current) {
    this.jdbc = jdbc;
    this.current = current;
  }

  @Transactional(readOnly = true)
  public Map<String, Object> dashboard(LocalDate from, LocalDate to, boolean report) {
    var actor = current.get();
    if (report && actor.getRole() != Role.DEMO) current.requireManager();
    if (to.isBefore(from) || from.plusYears(2).isBefore(to))
      throw BusinessException.invalid("Date range must be ordered and no longer than two years");
    var start = Timestamp.from(from.atStartOfDay(ZoneOffset.UTC).toInstant());
    var end = Timestamp.from(to.plusDays(1).atStartOfDay(ZoneOffset.UTC).toInstant());
    boolean all = actor.getRole() != Role.EMPLOYEE;
    String scope = " WHERE (? OR t.requester_id=?) AND t.created_at>=? AND t.created_at<? ";
    Object[] args = {all, actor.getId(), start, end};
    // The operational snapshot includes old outstanding tickets. Report cards use the selected
    // creation-date cohort, consistently with their charts and export.
    String metricScope = report ? scope : " WHERE (? OR t.requester_id=?) ";
    Object[] metricArgs = report ? args : new Object[] {all, actor.getId()};
    var metrics =
        jdbc.queryForMap(
            "SELECT count(*) FILTER(WHERE status NOT IN ('RESOLVED','CLOSED')) AS"
                + " open_tickets,count(*) FILTER(WHERE assignee_id="
                + actor.getId()
                + " AND status NOT IN ('RESOLVED','CLOSED')) AS assigned_to_me,count(*)"
                + " FILTER(WHERE resolved_at>=(now() AT TIME ZONE 'UTC')::date AT TIME ZONE 'UTC')"
                + " AS resolved_today,round(avg(extract(epoch"
                + " FROM(resolved_at-created_at))/3600)::numeric,1) AS"
                + " average_resolution_hours,round(100.0*count(*) FILTER(WHERE"
                + " resolved_at<=resolution_due_at)/nullif(count(*) FILTER(WHERE resolved_at IS NOT"
                + " NULL),0),1) AS sla_compliance FROM tickets t"
                + metricScope,
            metricArgs);
    metrics.put(
        "active_assets",
        jdbc.queryForObject(
            "SELECT count(*) FROM assets WHERE status<>'RETIRED' AND (? OR assigned_user_id=?)",
            Long.class,
            all,
            actor.getId()));
    metrics.put(
        "critical_incidents",
        all
            ? jdbc.queryForObject(
                "SELECT count(*) FROM incidents WHERE severity='CRITICAL' AND status<>'RESOLVED'",
                Long.class)
            : 0L);
    var result = new LinkedHashMap<String, Object>();
    result.put("metrics", metrics);
    result.put(
        "volume",
        jdbc.queryForList(
            "SELECT to_char(t.created_at AT TIME ZONE 'UTC','YYYY-MM-DD') AS name,count(*) AS"
                + " value,count(*) FILTER(WHERE resolved_at IS NOT NULL) AS resolved FROM tickets t"
                + scope
                + " GROUP BY name ORDER BY name",
            args));
    result.put(
        "priorities",
        jdbc.queryForList(
            "SELECT priority AS name,count(*) AS value FROM tickets t"
                + scope
                + " GROUP BY priority ORDER BY count(*) DESC",
            args));
    result.put(
        "departments",
        jdbc.queryForList(
            "SELECT d.name,count(*) AS value FROM tickets t JOIN departments d ON"
                + " d.id=t.department_id"
                + scope
                + " GROUP BY d.name ORDER BY count(*) DESC",
            args));
    result.put(
        "workload",
        jdbc.queryForList(
            "SELECT u.display_name AS name,count(*) AS value FROM tickets t JOIN users u ON"
                + " u.id=t.assignee_id"
                + scope
                + " AND t.status NOT IN ('RESOLVED','CLOSED') GROUP BY u.display_name ORDER BY"
                + " count(*) DESC LIMIT 10",
            args));
    result.put(
        "activity",
        jdbc.queryForList(
            "SELECT a.id,a.action,a.detail,a.created_at,a.resource_id FROM audit_events a WHERE"
                + " a.resource_type='ticket' AND EXISTS(SELECT 1 FROM tickets t WHERE"
                + " t.id=a.resource_id AND (? OR t.requester_id=?)) AND (? OR"
                + " a.action<>'INTERNAL_NOTE') ORDER BY a.created_at DESC LIMIT 6",
            all,
            actor.getId(),
            actor.getRole().staff()));
    if (report) {
      result.put(
          "incidents",
          jdbc.queryForList(
              "SELECT severity AS name,count(*) AS value FROM incidents WHERE created_at>=? AND"
                  + " created_at<? GROUP BY severity",
              start,
              end));
      result.put(
          "assets",
          jdbc.queryForList("SELECT status AS name,count(*) AS value FROM assets GROUP BY status"));
      result.put(
          "asset_lifecycle",
          jdbc.queryForList(
              "SELECT type AS name,count(*) AS value,count(*) FILTER(WHERE"
                  + " warranty_expiration<current_date) AS"
                  + " expired_warranties,round(avg(current_date-purchase_date)) AS average_age_days"
                  + " FROM assets GROUP BY type"));
    }
    return result;
  }
}
