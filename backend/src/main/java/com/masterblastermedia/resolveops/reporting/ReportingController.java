package com.masterblastermedia.resolveops.reporting;

import com.masterblastermedia.resolveops.shared.Csv;
import java.time.LocalDate;
import java.util.*;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1")
public class ReportingController {
  private final ReportingService service;

  public ReportingController(ReportingService service) {
    this.service = service;
  }

  @GetMapping("/dashboard")
  Map<String, Object> dashboard() {
    return service.dashboard(
        LocalDate.now(java.time.ZoneOffset.UTC).minusDays(30),
        LocalDate.now(java.time.ZoneOffset.UTC),
        false);
  }

  @GetMapping("/reports")
  Map<String, Object> reports(@RequestParam LocalDate from, @RequestParam LocalDate to) {
    return service.dashboard(from, to, true);
  }

  @GetMapping(value = "/reports/export", produces = "text/csv")
  ResponseEntity<String> export(@RequestParam LocalDate from, @RequestParam LocalDate to) {
    var data = service.dashboard(from, to, true);
    var csv = new StringBuilder(Csv.row(List.of("Section", "Metric", "Value")));
    data.forEach(
        (section, value) -> {
          if (value instanceof Map<?, ?> map)
            map.forEach((key, v) -> csv.append(Csv.row(Arrays.asList(section, key, v))));
          else if (value instanceof List<?> list && !section.equals("activity"))
            for (Object entry : list)
              if (entry instanceof Map<?, ?> row) {
                csv.append(Csv.row(Arrays.asList(section, row.get("name"), row.get("value"))));
                for (String extra : List.of("resolved", "expired_warranties", "average_age_days"))
                  if (row.containsKey(extra))
                    csv.append(
                        Csv.row(
                            Arrays.asList(section + ":" + extra, row.get("name"), row.get(extra))));
              }
        });
    return ResponseEntity.ok()
        .header("Content-Disposition", "attachment; filename=resolveops-report.csv")
        .body(csv.toString());
  }
}
