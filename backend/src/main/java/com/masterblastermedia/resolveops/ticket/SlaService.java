package com.masterblastermedia.resolveops.ticket;

import java.time.Instant;
import org.springframework.stereotype.Service;

@Service
public class SlaService {
  private final SlaPolicyStore policies;

  public SlaService(SlaPolicyStore policies) {
    this.policies = policies;
  }

  public record Deadlines(Instant response, Instant resolution) {}

  public Deadlines calculate(Priority priority, Instant now) {
    var policy = policies.get(priority);
    return new Deadlines(
        SlaCalendar.deadline(
            now,
            policy.response(),
            policy.zone(),
            policy.start(),
            policy.end(),
            policy.weekdays(),
            policy.holidays()),
        SlaCalendar.deadline(
            now,
            policy.resolution(),
            policy.zone(),
            policy.start(),
            policy.end(),
            policy.weekdays(),
            policy.holidays()));
  }
}
