package com.masterblastermedia.resolveops.knowledgebase;

import com.masterblastermedia.resolveops.shared.PageResponse;
import jakarta.validation.Valid;
import java.util.*;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/knowledge-articles")
public class KnowledgeController {
  private final KnowledgeService service;

  public KnowledgeController(KnowledgeService service) {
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
  Map<String, Object> create(@Valid @RequestBody KnowledgeService.Input input) {
    return service.save(null, input);
  }

  @PutMapping("/{id}")
  Map<String, Object> update(
      @PathVariable long id, @Valid @RequestBody KnowledgeService.Input input) {
    return service.save(id, input);
  }

  @GetMapping("/{id}/versions")
  List<Map<String, Object>> versions(@PathVariable long id) {
    return service.versions(id);
  }

  public record Link(long ticketId) {}

  @PostMapping("/{id}/tickets")
  void link(@PathVariable long id, @RequestBody Link input) {
    service.link(id, input.ticketId());
  }
}
