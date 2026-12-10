package com.masterblastermedia.resolveops.ticket;

import com.masterblastermedia.resolveops.shared.BusinessException;
import java.time.*;
import java.util.*;

public final class TicketWorkflow {
  private static final Map<TicketStatus, Set<TicketStatus>> TRANSITIONS =
      Map.of(
          TicketStatus.OPEN, Set.of(TicketStatus.ASSIGNED, TicketStatus.IN_PROGRESS),
          TicketStatus.ASSIGNED, Set.of(TicketStatus.IN_PROGRESS, TicketStatus.PENDING),
          TicketStatus.IN_PROGRESS, Set.of(TicketStatus.PENDING, TicketStatus.RESOLVED),
          TicketStatus.PENDING, Set.of(TicketStatus.IN_PROGRESS, TicketStatus.RESOLVED),
          TicketStatus.RESOLVED, Set.of(TicketStatus.CLOSED, TicketStatus.REOPENED),
          TicketStatus.CLOSED, Set.of(TicketStatus.REOPENED),
          TicketStatus.REOPENED, Set.of(TicketStatus.ASSIGNED, TicketStatus.IN_PROGRESS));

  private TicketWorkflow() {}

  public static void validate(
      TicketStatus from, TicketStatus to, String resolution, Instant resolvedAt, Instant now) {
    if (from != to && !TRANSITIONS.get(from).contains(to))
      throw BusinessException.conflict("Cannot move from " + from + " to " + to);
    if ((to == TicketStatus.RESOLVED || to == TicketStatus.CLOSED)
        && (resolution == null || resolution.isBlank()))
      throw BusinessException.invalid("Resolution details are required");
    if (from == to) return;
    if (to == TicketStatus.REOPENED
        && (resolvedAt == null || resolvedAt.plus(Duration.ofDays(14)).isBefore(now)))
      throw BusinessException.conflict("Tickets can only reopen within 14 days of resolution");
  }
}
