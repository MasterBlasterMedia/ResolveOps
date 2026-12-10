package com.masterblastermedia.resolveops.ticket;

import static com.masterblastermedia.resolveops.ticket.TicketDtos.*;

import com.masterblastermedia.resolveops.shared.*;
import jakarta.validation.Valid;
import java.util.*;
import org.springframework.http.*;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/tickets")
public class TicketController {
  private final TicketService service;

  public TicketController(TicketService service) {
    this.service = service;
  }

  @GetMapping
  PageResponse<View> list(
      @RequestParam(defaultValue = "") String search,
      @RequestParam(required = false) TicketStatus status,
      @RequestParam(required = false) Priority priority,
      @RequestParam(defaultValue = "false") boolean mine,
      @RequestParam(defaultValue = "0") int page,
      @RequestParam(defaultValue = "20") int size,
      @RequestParam(defaultValue = "created") String sort) {
    return service.list(search, status, priority, mine, page, size, sort);
  }

  @GetMapping("/{id}")
  View get(@PathVariable long id) {
    return service.get(id);
  }

  @PostMapping
  @ResponseStatus(HttpStatus.CREATED)
  View create(@Valid @RequestBody Create input) {
    return service.create(input);
  }

  @PutMapping("/{id}")
  View update(@PathVariable long id, @Valid @RequestBody Update input) {
    return service.update(id, input);
  }

  public record Escalate(long version) {}

  @PostMapping("/{id}/escalate")
  View escalate(@PathVariable long id, @RequestBody Escalate input) {
    return service.escalate(id, input.version());
  }

  @GetMapping("/{id}/comments")
  List<TicketService.CommentView> comments(@PathVariable long id) {
    return service.comments(id);
  }

  @PostMapping("/{id}/comments")
  @ResponseStatus(HttpStatus.CREATED)
  void comment(@PathVariable long id, @Valid @RequestBody Comment input) {
    service.comment(id, input);
  }

  @GetMapping("/{id}/history")
  List<Map<String, Object>> history(@PathVariable long id) {
    return service.history(id);
  }

  @GetMapping(value = "/export", produces = "text/csv")
  ResponseEntity<String> export(
      @RequestParam(defaultValue = "") String search,
      @RequestParam(required = false) TicketStatus status,
      @RequestParam(required = false) Priority priority,
      @RequestParam(defaultValue = "false") boolean mine,
      @RequestParam(defaultValue = "created") String sort) {
    var data = service.list(search, status, priority, mine, 0, 100, sort);
    var csv = new StringBuilder(Csv.row(List.of("ID", "Title", "Priority", "Status", "Created")));
    data.items()
        .forEach(
            t ->
                csv.append(
                    Csv.row(List.of(t.id(), t.title(), t.priority(), t.status(), t.createdAt()))));
    return ResponseEntity.ok()
        .header("Content-Disposition", "attachment; filename=tickets.csv")
        .header("X-Export-Limit", "100")
        .body(csv.toString());
  }
}
