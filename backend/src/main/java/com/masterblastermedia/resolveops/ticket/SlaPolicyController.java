package com.masterblastermedia.resolveops.ticket;

import com.masterblastermedia.resolveops.audit.AuditService;
import com.masterblastermedia.resolveops.security.CurrentUser;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import java.time.*;
import java.util.*;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/sla-policies")
public class SlaPolicyController {
  private final JdbcTemplate jdbc;
  private final CurrentUser current;
  private final AuditService audit;
  private final org.springframework.context.ApplicationEventPublisher events;

  public SlaPolicyController(
      JdbcTemplate jdbc,
      CurrentUser current,
      AuditService audit,
      org.springframework.context.ApplicationEventPublisher events) {
    this.jdbc = jdbc;
    this.current = current;
    this.audit = audit;
    this.events = events;
  }

  @GetMapping
  List<Map<String, Object>> list() {
    current.get();
    return jdbc.queryForList("SELECT * FROM sla_policies ORDER BY resolution_minutes");
  }

  public record Policy(
      @Min(1) @Max(100000) int responseMinutes,
      @Min(1) @Max(100000) int resolutionMinutes,
      @Min(0) @Max(100000) int escalationMinutes,
      @NotBlank String timezone,
      @Min(0) @Max(23) int businessStart,
      @Min(1) @Max(24) int businessEnd,
      boolean businessDaysOnly,
      @NotNull @Size(max = 100) Set<LocalDate> holidays) {}

  @PutMapping("/{priority}")
  @Transactional
  void update(@PathVariable Priority priority, @Valid @RequestBody Policy input) {
    current.requireManager();
    if (input.responseMinutes() > input.resolutionMinutes()
        || input.escalationMinutes() > input.resolutionMinutes())
      throw com.masterblastermedia.resolveops.shared.BusinessException.invalid(
          "Response and escalation targets cannot exceed the resolution target");
    SlaCalendar.deadline(
        Instant.now(),
        input.responseMinutes(),
        ZoneId.of(input.timezone()),
        input.businessStart(),
        input.businessEnd(),
        input.businessDaysOnly(),
        input.holidays());
    jdbc.update(
        "UPDATE sla_policies SET"
            + " response_minutes=?,resolution_minutes=?,escalation_minutes=?,timezone=?,business_start=?,business_end=?,business_days_only=?,holidays=?"
            + " WHERE priority=?",
        input.responseMinutes(),
        input.resolutionMinutes(),
        input.escalationMinutes(),
        input.timezone(),
        input.businessStart(),
        input.businessEnd(),
        input.businessDaysOnly(),
        String.join(",", input.holidays().stream().sorted().map(LocalDate::toString).toList()),
        priority.name());
    audit.record(
        current.get().getId(),
        "sla",
        priority.ordinal(),
        "POLICY_UPDATED",
        "Applies to newly created, reprioritized and reopened tickets");
    events.publishEvent(new SlaPolicyStore.Changed(priority));
  }
}
