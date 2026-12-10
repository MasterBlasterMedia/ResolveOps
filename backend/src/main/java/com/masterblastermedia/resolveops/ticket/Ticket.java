package com.masterblastermedia.resolveops.ticket;

import jakarta.persistence.*;
import java.time.Instant;

@Entity
@Table(name = "tickets")
public class Ticket {
  @Id
  @GeneratedValue(strategy = GenerationType.IDENTITY)
  private Long id;

  private String title;
  private String description;
  private String category;

  @Enumerated(EnumType.STRING)
  private Priority priority;

  @Enumerated(EnumType.STRING)
  private TicketStatus status;

  private Long requesterId;
  private Long assigneeId;
  private Long departmentId;
  private Long assetId;
  private Long incidentId;
  private Instant responseDueAt;
  private Instant resolutionDueAt;
  private Instant respondedAt;
  private Instant resolvedAt;
  private String resolution;
  private boolean escalated;
  @Version private long version;
  private Instant createdAt;
  private Instant updatedAt;

  public Ticket() {}

  public Long getId() {
    return id;
  }

  public String getTitle() {
    return title;
  }

  public void setTitle(String value) {
    this.title = value;
  }

  public String getDescription() {
    return description;
  }

  public void setDescription(String value) {
    this.description = value;
  }

  public String getCategory() {
    return category;
  }

  public void setCategory(String value) {
    this.category = value;
  }

  public Priority getPriority() {
    return priority;
  }

  public void setPriority(Priority value) {
    this.priority = value;
  }

  public TicketStatus getStatus() {
    return status;
  }

  public void setStatus(TicketStatus value) {
    this.status = value;
  }

  public Long getRequesterId() {
    return requesterId;
  }

  public void setRequesterId(Long value) {
    this.requesterId = value;
  }

  public Long getAssigneeId() {
    return assigneeId;
  }

  public void setAssigneeId(Long value) {
    this.assigneeId = value;
  }

  public Long getDepartmentId() {
    return departmentId;
  }

  public void setDepartmentId(Long value) {
    this.departmentId = value;
  }

  public Long getAssetId() {
    return assetId;
  }

  public void setAssetId(Long value) {
    this.assetId = value;
  }

  public Long getIncidentId() {
    return incidentId;
  }

  public void setIncidentId(Long value) {
    this.incidentId = value;
  }

  public Instant getResponseDueAt() {
    return responseDueAt;
  }

  public void setResponseDueAt(Instant value) {
    this.responseDueAt = value;
  }

  public Instant getResolutionDueAt() {
    return resolutionDueAt;
  }

  public void setResolutionDueAt(Instant value) {
    this.resolutionDueAt = value;
  }

  public Instant getRespondedAt() {
    return respondedAt;
  }

  public void setRespondedAt(Instant value) {
    this.respondedAt = value;
  }

  public Instant getResolvedAt() {
    return resolvedAt;
  }

  public void setResolvedAt(Instant value) {
    this.resolvedAt = value;
  }

  public String getResolution() {
    return resolution;
  }

  public void setResolution(String value) {
    this.resolution = value;
  }

  public boolean getEscalated() {
    return escalated;
  }

  public void setEscalated(boolean value) {
    this.escalated = value;
  }

  public long getVersion() {
    return version;
  }

  public Instant getCreatedAt() {
    return createdAt;
  }

  public void setCreatedAt(Instant value) {
    this.createdAt = value;
  }

  public Instant getUpdatedAt() {
    return updatedAt;
  }

  public void setUpdatedAt(Instant value) {
    this.updatedAt = value;
  }
}
