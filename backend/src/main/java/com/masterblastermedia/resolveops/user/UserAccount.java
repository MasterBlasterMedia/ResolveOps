package com.masterblastermedia.resolveops.user;

import jakarta.persistence.*;

@Entity
@Table(name = "users")
public class UserAccount {
  @Id
  @GeneratedValue(strategy = GenerationType.IDENTITY)
  private Long id;

  private String email;
  private String displayName;
  private String passwordHash;

  @Enumerated(EnumType.STRING)
  private Role role;

  private boolean active;
  private Long departmentId;
  @Version private long version;

  protected UserAccount() {}

  public Long getId() {
    return id;
  }

  public String getEmail() {
    return email;
  }

  public String getDisplayName() {
    return displayName;
  }

  public String getPasswordHash() {
    return passwordHash;
  }

  public Role getRole() {
    return role;
  }

  public boolean isActive() {
    return active;
  }

  public Long getDepartmentId() {
    return departmentId;
  }

  public long getVersion() {
    return version;
  }
}
