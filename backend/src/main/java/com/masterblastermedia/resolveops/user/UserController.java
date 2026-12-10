package com.masterblastermedia.resolveops.user;

import com.masterblastermedia.resolveops.shared.PageResponse;
import jakarta.validation.Valid;
import java.util.*;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/users")
public class UserController {
  private final UserAdministrationService service;

  public UserController(UserAdministrationService service) {
    this.service = service;
  }

  @GetMapping
  PageResponse<Map<String, Object>> list(
      @RequestParam(defaultValue = "0") int page, @RequestParam(defaultValue = "20") int size) {
    return service.list(page, size);
  }

  @GetMapping("/directory")
  List<Map<String, Object>> directory() {
    return service.directory();
  }

  @PostMapping
  @ResponseStatus(HttpStatus.CREATED)
  Map<String, Long> create(@Valid @RequestBody UserAdministrationService.Input input) {
    return Map.of("id", service.save(null, input));
  }

  @PutMapping("/{id}")
  Map<String, Long> update(
      @PathVariable long id, @Valid @RequestBody UserAdministrationService.Input input) {
    return Map.of("id", service.save(id, input));
  }
}
