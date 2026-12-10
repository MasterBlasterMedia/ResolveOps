package com.masterblastermedia.resolveops.asset;

import com.masterblastermedia.resolveops.shared.*;
import jakarta.validation.Valid;
import java.util.*;
import org.springframework.http.*;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/assets")
public class AssetController {
  private final AssetService service;

  public AssetController(AssetService service) {
    this.service = service;
  }

  @GetMapping
  PageResponse<Map<String, Object>> list(
      @RequestParam(defaultValue = "") String search,
      @RequestParam(defaultValue = "") String status,
      @RequestParam(defaultValue = "0") int page,
      @RequestParam(defaultValue = "20") int size) {
    return service.list(search, status, page, size);
  }

  @GetMapping("/{id}")
  Map<String, Object> get(@PathVariable long id) {
    return service.get(id);
  }

  @PostMapping
  @ResponseStatus(HttpStatus.CREATED)
  Map<String, Object> create(@Valid @RequestBody AssetService.Input input) {
    return service.save(null, input);
  }

  @PutMapping("/{id}")
  Map<String, Object> update(@PathVariable long id, @Valid @RequestBody AssetService.Input input) {
    return service.save(id, input);
  }

  @GetMapping("/{id}/history")
  List<Map<String, Object>> history(@PathVariable long id) {
    return service.history(id);
  }

  @GetMapping(value = "/export", produces = "text/csv")
  ResponseEntity<String> export(
      @RequestParam(defaultValue = "") String search,
      @RequestParam(defaultValue = "") String status) {
    var csv = new StringBuilder(Csv.row(List.of("Tag", "Type", "Model", "Status", "Department")));
    service
        .list(search, status, 0, 100)
        .items()
        .forEach(
            a ->
                csv.append(
                    Csv.row(
                        List.of(
                            a.get("asset_tag"),
                            a.get("type"),
                            a.get("model"),
                            a.get("status"),
                            a.get("department_name")))));
    return ResponseEntity.ok()
        .header("Content-Disposition", "attachment; filename=assets.csv")
        .header("X-Export-Limit", "100")
        .body(csv.toString());
  }
}
