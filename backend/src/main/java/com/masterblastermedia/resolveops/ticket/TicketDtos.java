package com.masterblastermedia.resolveops.ticket;

import jakarta.validation.constraints.*;
import java.time.Instant;

public final class TicketDtos {
  private TicketDtos() {}

  public record Create(
      @NotBlank @Size(max = 180) String title,
      @NotBlank @Size(max = 10000) String description,
      @NotBlank @Size(max = 60) String category,
      @NotNull Priority priority,
      Long assetId) {}

  public record Update(
      @Min(0) long version,
      @NotBlank @Size(max = 180) String title,
      @NotBlank @Size(max = 10000) String description,
      @NotBlank @Size(max = 60) String category,
      @NotNull Priority priority,
      @NotNull TicketStatus status,
      Long assigneeId,
      @Size(max = 10000) String resolution) {}

  public record Comment(@NotBlank @Size(max = 5000) String body, boolean internal) {}

  public record View(
      long id,
      String title,
      String description,
      String category,
      Priority priority,
      TicketStatus status,
      long requesterId,
      Long assigneeId,
      long departmentId,
      Long assetId,
      Long incidentId,
      Instant responseDueAt,
      Instant resolutionDueAt,
      Instant respondedAt,
      Instant resolvedAt,
      String resolution,
      boolean escalated,
      long version,
      Instant createdAt,
      Instant updatedAt) {
    public static View from(Ticket t) {
      return new View(
          t.getId(),
          t.getTitle(),
          t.getDescription(),
          t.getCategory(),
          t.getPriority(),
          t.getStatus(),
          t.getRequesterId(),
          t.getAssigneeId(),
          t.getDepartmentId(),
          t.getAssetId(),
          t.getIncidentId(),
          t.getResponseDueAt(),
          t.getResolutionDueAt(),
          t.getRespondedAt(),
          t.getResolvedAt(),
          t.getResolution(),
          t.getEscalated(),
          t.getVersion(),
          t.getCreatedAt(),
          t.getUpdatedAt());
    }
  }
}
