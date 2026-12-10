package com.masterblastermedia.resolveops.ticket;

import java.time.*;
import java.util.Set;

/** Adds actual elapsed working minutes, preserving zone rules at DST boundaries. */
public final class SlaCalendar {
  private SlaCalendar() {}

  public static Instant deadline(
      Instant start,
      int minutes,
      ZoneId zone,
      int startHour,
      int endHour,
      boolean weekdays,
      Set<LocalDate> holidays) {
    if (minutes < 1 || minutes > 100000 || startHour < 0 || endHour > 24 || startHour >= endHour)
      throw new IllegalArgumentException("Invalid SLA policy");
    if (!weekdays) return start.plus(Duration.ofMinutes(minutes));
    ZonedDateTime cursor = start.atZone(zone);
    long remaining = minutes;
    while (remaining > 0) {
      LocalDate date = cursor.toLocalDate();
      if (date.getDayOfWeek() == DayOfWeek.SATURDAY
          || date.getDayOfWeek() == DayOfWeek.SUNDAY
          || holidays.contains(date)) {
        cursor = date.plusDays(1).atTime(startHour, 0).atZone(zone);
        continue;
      }
      ZonedDateTime open = date.atTime(startHour, 0).atZone(zone);
      ZonedDateTime close =
          endHour == 24
              ? date.plusDays(1).atStartOfDay(zone)
              : date.atTime(endHour, 0).atZone(zone);
      if (cursor.isBefore(open)) cursor = open;
      long available = Duration.between(cursor, close).toMinutes();
      if (available <= 0) {
        cursor = date.plusDays(1).atTime(startHour, 0).atZone(zone);
        continue;
      }
      if (remaining <= available) return cursor.plusMinutes(remaining).toInstant();
      remaining -= available;
      cursor = date.plusDays(1).atTime(startHour, 0).atZone(zone);
    }
    return cursor.toInstant();
  }
}
