package com.masterblastermedia.resolveops.ticket;

import java.io.Serializable;
import java.time.*;
import java.util.*;
import org.springframework.cache.annotation.*;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.event.*;

@Service
public class SlaPolicyStore {
  private final JdbcTemplate jdbc;

  public SlaPolicyStore(JdbcTemplate jdbc) {
    this.jdbc = jdbc;
  }

  public record Policy(
      int response,
      int resolution,
      ZoneId zone,
      int start,
      int end,
      boolean weekdays,
      Set<LocalDate> holidays)
      implements Serializable {}

  public record Changed(Priority priority) {}

  @Cacheable(cacheNames = "slaPolicies", key = "#priority.name()")
  public Policy get(Priority priority) {
    return jdbc.queryForObject(
        "SELECT * FROM sla_policies WHERE priority=?",
        (rs, n) -> {
          var holidays = new HashSet<LocalDate>();
          for (String day : rs.getString("holidays").split(","))
            if (!day.isBlank()) holidays.add(LocalDate.parse(day.trim()));
          return new Policy(
              rs.getInt("response_minutes"),
              rs.getInt("resolution_minutes"),
              ZoneId.of(rs.getString("timezone")),
              rs.getInt("business_start"),
              rs.getInt("business_end"),
              rs.getBoolean("business_days_only"),
              holidays);
        },
        priority.name());
  }

  @TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT)
  @CacheEvict(cacheNames = "slaPolicies", key = "#event.priority().name()")
  public void changed(Changed event) {
    /* Evict only after the database change commits. */
  }
}
