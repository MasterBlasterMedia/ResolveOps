package com.masterblastermedia.resolveops.ticket;

import static org.junit.jupiter.api.Assertions.*;

import com.masterblastermedia.resolveops.shared.BusinessException;
import java.time.*;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.junit.jupiter.params.provider.EnumSource;

class TicketWorkflowTest {
  private final Instant now = Instant.parse("2026-12-10T12:00:00Z");

  @ParameterizedTest
  @CsvSource({
    "OPEN,ASSIGNED",
    "OPEN,IN_PROGRESS",
    "ASSIGNED,IN_PROGRESS",
    "ASSIGNED,PENDING",
    "IN_PROGRESS,PENDING",
    "IN_PROGRESS,RESOLVED",
    "PENDING,IN_PROGRESS",
    "PENDING,RESOLVED",
    "RESOLVED,CLOSED",
    "RESOLVED,REOPENED",
    "CLOSED,REOPENED",
    "REOPENED,ASSIGNED",
    "REOPENED,IN_PROGRESS"
  })
  void acceptsBusinessTransitions(TicketStatus from, TicketStatus to) {
    assertDoesNotThrow(
        () -> TicketWorkflow.validate(from, to, "Verified recovery", now.minusSeconds(3600), now));
  }

  @ParameterizedTest
  @CsvSource({
    "OPEN,CLOSED",
    "OPEN,RESOLVED",
    "ASSIGNED,CLOSED",
    "IN_PROGRESS,OPEN",
    "PENDING,OPEN",
    "CLOSED,IN_PROGRESS",
    "RESOLVED,ASSIGNED",
    "REOPENED,CLOSED"
  })
  void rejectsInvalidTransitions(TicketStatus from, TicketStatus to) {
    assertThrows(
        BusinessException.class, () -> TicketWorkflow.validate(from, to, "Done", now, now));
  }

  @ParameterizedTest
  @EnumSource(TicketStatus.class)
  void editingWithoutTransitionIsAllowed(TicketStatus status) {
    assertDoesNotThrow(
        () -> TicketWorkflow.validate(status, status, "Preserved resolution", null, now));
  }

  @ParameterizedTest
  @EnumSource(
      value = TicketStatus.class,
      names = {"RESOLVED", "CLOSED"})
  void completedTicketsCannotLoseTheirResolution(TicketStatus status) {
    assertThrows(
        BusinessException.class, () -> TicketWorkflow.validate(status, status, " ", now, now));
  }

  @Test
  void resolutionRequiresExplanation() {
    assertThrows(
        BusinessException.class,
        () ->
            TicketWorkflow.validate(
                TicketStatus.IN_PROGRESS, TicketStatus.RESOLVED, " ", null, now));
  }

  @Test
  void expiredReopenIsRejected() {
    assertThrows(
        BusinessException.class,
        () ->
            TicketWorkflow.validate(
                TicketStatus.CLOSED,
                TicketStatus.REOPENED,
                "",
                now.minus(Duration.ofDays(15)),
                now));
  }

  @Test
  void missingResolutionDateCannotReopen() {
    assertThrows(
        BusinessException.class,
        () -> TicketWorkflow.validate(TicketStatus.RESOLVED, TicketStatus.REOPENED, "", null, now));
  }

  @Test
  void exactReopenBoundaryIsAllowed() {
    assertDoesNotThrow(
        () ->
            TicketWorkflow.validate(
                TicketStatus.CLOSED,
                TicketStatus.REOPENED,
                "",
                now.minus(Duration.ofDays(14)),
                now));
  }
}
