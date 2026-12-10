package com.masterblastermedia.resolveops.audit;

import com.masterblastermedia.resolveops.security.CurrentUser;
import com.masterblastermedia.resolveops.shared.PageResponse;
import java.util.*;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/audit-events")
public class AuditController {
  private final JdbcTemplate jdbc;
  private final CurrentUser current;

  public AuditController(JdbcTemplate jdbc, CurrentUser current) {
    this.jdbc = jdbc;
    this.current = current;
  }

  @GetMapping
  PageResponse<Map<String, Object>> list(
      @RequestParam(defaultValue = "0") int page, @RequestParam(defaultValue = "20") int size) {
    current.requireManager();
    PageResponse.validate(page, size);
    return new PageResponse<>(
        jdbc.queryForList(
            "SELECT a.*,u.display_name AS actor FROM audit_events a LEFT JOIN users u ON"
                + " u.id=a.actor_id ORDER BY a.created_at DESC LIMIT ? OFFSET ?",
            size,
            page * size),
        jdbc.queryForObject("SELECT count(*) FROM audit_events", Long.class),
        page,
        size);
  }
}
