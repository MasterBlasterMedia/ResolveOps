package com.masterblastermedia.resolveops.audit;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;

@Service
public class AuditService {
  private final JdbcTemplate jdbc;

  public AuditService(JdbcTemplate jdbc) {
    this.jdbc = jdbc;
  }

  public void record(Long actor, String type, long id, String action, String detail) {
    jdbc.update(
        "INSERT INTO audit_events(actor_id,resource_type,resource_id,action,detail) VALUES"
            + " (?,?,?,?,?)",
        actor,
        type,
        id,
        action,
        detail);
  }
}
