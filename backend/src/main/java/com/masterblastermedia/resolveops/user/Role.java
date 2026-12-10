package com.masterblastermedia.resolveops.user;

public enum Role {
  ADMIN,
  MANAGER,
  TECHNICIAN,
  EMPLOYEE,
  DEMO;

  public boolean staff() {
    return this == ADMIN || this == MANAGER || this == TECHNICIAN;
  }

  public boolean manager() {
    return this == ADMIN || this == MANAGER;
  }
}
