package com.masterblastermedia.resolveops.notification;

import com.masterblastermedia.resolveops.security.CurrentUser;
import com.masterblastermedia.resolveops.shared.BusinessException;
import java.util.*;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/notifications")
public class NotificationController {
  private final JdbcTemplate jdbc;
  private final CurrentUser current;

  public NotificationController(JdbcTemplate jdbc, CurrentUser current) {
    this.jdbc = jdbc;
    this.current = current;
  }

  @GetMapping
  List<Map<String, Object>> list() {
    return jdbc.queryForList(
        "SELECT id,title,message,link,read_at,created_at FROM notifications WHERE recipient_id=?"
            + " ORDER BY created_at DESC LIMIT 50",
        current.get().getId());
  }

  @PostMapping("/{id}/read")
  void read(@PathVariable long id) {
    current.requireWriter();
    if (jdbc.update(
            "UPDATE notifications SET read_at=coalesce(read_at,now()) WHERE id=? AND"
                + " recipient_id=?",
            id,
            current.get().getId())
        == 0) throw BusinessException.notFound();
  }
}
