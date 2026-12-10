package com.masterblastermedia.resolveops.ticket;

import static org.junit.jupiter.api.Assertions.*;

import java.time.*;
import java.util.Set;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;

class SlaCalendarTest {
  private final ZoneId newYork = ZoneId.of("America/New_York");

  @ParameterizedTest
  @CsvSource({
    "2026-12-07T14:00:00Z,60,2026-12-07T15:00:00Z",
    "2026-12-07T12:00:00Z,60,2026-12-07T15:00:00Z",
    "2026-12-07T21:30:00Z,60,2026-12-08T14:30:00Z",
    "2026-12-11T21:30:00Z,60,2026-12-14T14:30:00Z",
    "2026-12-12T15:00:00Z,60,2026-12-14T15:00:00Z",
    "2026-03-06T21:30:00Z,60,2026-03-09T13:30:00Z",
    "2026-10-30T20:30:00Z,60,2026-11-02T14:30:00Z",
    "2026-12-07T14:00:00Z,480,2026-12-07T22:00:00Z",
    "2026-12-07T22:00:00Z,1,2026-12-08T14:01:00Z"
  })
  void workingHoursHandleWeekendsAndDaylightSaving(String start, int minutes, String expected) {
    assertEquals(
        Instant.parse(expected),
        SlaCalendar.deadline(Instant.parse(start), minutes, newYork, 9, 17, true, Set.of()));
  }

  @Test
  void holidaysAreExcluded() {
    assertEquals(
        Instant.parse("2026-12-28T15:00:00Z"),
        SlaCalendar.deadline(
            Instant.parse("2026-12-24T22:00:00Z"),
            60,
            newYork,
            9,
            17,
            true,
            Set.of(LocalDate.parse("2026-12-25"))));
  }

  @Test
  void criticalTicketsUseElapsedTimeAcrossDst() {
    assertEquals(
        Instant.parse("2026-03-08T08:30:00Z"),
        SlaCalendar.deadline(
            Instant.parse("2026-03-08T06:30:00Z"), 120, newYork, 9, 17, false, Set.of()));
  }

  @Test
  void zoneIsNotAssumedToBeNewYork() {
    assertEquals(
        Instant.parse("2026-12-07T01:00:00Z"),
        SlaCalendar.deadline(
            Instant.parse("2026-12-06T23:00:00Z"),
            60,
            ZoneId.of("Asia/Tokyo"),
            9,
            17,
            true,
            Set.of()));
  }

  @Test
  void midnightClosingHourIsSupported() {
    assertEquals(
        Instant.parse("2026-12-08T00:00:00Z"),
        SlaCalendar.deadline(
            Instant.parse("2026-12-07T23:00:00Z"), 60, ZoneOffset.UTC, 9, 24, true, Set.of()));
  }

  @Test
  void invalidWindowsFailFast() {
    assertThrows(
        IllegalArgumentException.class,
        () -> SlaCalendar.deadline(Instant.now(), 10, newYork, 17, 9, true, Set.of()));
  }

  @Test
  void excessiveTargetsFailFast() {
    assertThrows(
        IllegalArgumentException.class,
        () -> SlaCalendar.deadline(Instant.now(), 100001, newYork, 9, 17, true, Set.of()));
  }
}
