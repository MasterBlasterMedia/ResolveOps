package com.masterblastermedia.resolveops.incident;

import com.masterblastermedia.resolveops.shared.PageResponse;
import jakarta.validation.Valid;
import java.util.Map;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/incidents")
public class IncidentController {
  private final IncidentService service;

  public IncidentController(IncidentService service) {
    this.service = service;
  }

  @GetMapping
  PageResponse<Map<String, Object>> list(
      @RequestParam(defaultValue = "") String search,
      @RequestParam(defaultValue = "0") int page,
      @RequestParam(defaultValue = "20") int size) {
    return service.list(search, page, size);
  }

  @GetMapping("/{id}")
  Map<String, Object> get(@PathVariable long id) {
    return service.get(id);
  }

  @PostMapping
  @ResponseStatus(HttpStatus.CREATED)
  Map<String, Object> create(@Valid @RequestBody IncidentService.Input input) {
    return service.save(null, input);
  }

  @PutMapping("/{id}")
  Map<String, Object> update(
      @PathVariable long id, @Valid @RequestBody IncidentService.Input input) {
    return service.save(id, input);
  }

  public record Escalation(long version) {}

  @PostMapping("/{id}/escalate")
  void escalate(@PathVariable long id, @RequestBody Escalation input) {
    service.escalate(id, input.version());
  }

  public record Link(long ticketId, long ticketVersion) {}

  @PostMapping("/{id}/tickets")
  void link(@PathVariable long id, @RequestBody Link input) {
    service.link(id, input.ticketId(), input.ticketVersion());
  }

  @GetMapping("/{id}/timeline")
  Map<String, Object> timeline(@PathVariable long id) {
    return service.timeline(id);
  }
}
