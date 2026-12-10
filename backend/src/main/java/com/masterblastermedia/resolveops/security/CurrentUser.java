package com.masterblastermedia.resolveops.security;

import com.masterblastermedia.resolveops.user.*;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;

@Component
public class CurrentUser {
  private final UserRepository users;
  private final HttpServletRequest request;

  public CurrentUser(UserRepository users, HttpServletRequest request) {
    this.users = users;
    this.request = request;
  }

  public UserAccount get() {
    var auth = SecurityContextHolder.getContext().getAuthentication();
    if (auth == null) throw new AccessDeniedException("Authentication required");
    var user =
        users
            .findByEmailIgnoreCase(auth.getName())
            .filter(UserAccount::isActive)
            .orElseThrow(() -> new AccessDeniedException("Account unavailable"));
    var session = request.getSession(false);
    if (session == null
        || !Long.valueOf(user.getVersion()).equals(session.getAttribute("accountVersion")))
      throw new AccessDeniedException("Account changed. Please sign in again.");
    return user;
  }

  public void requireStaff() {
    if (!get().getRole().staff()) throw new AccessDeniedException("Staff role required");
  }

  public void requireManager() {
    if (!get().getRole().manager()) throw new AccessDeniedException("Manager role required");
  }

  public void requireAdmin() {
    if (get().getRole() != Role.ADMIN)
      throw new AccessDeniedException("Administrator role required");
  }

  public void requireWriter() {
    if (get().getRole() == Role.DEMO) throw new AccessDeniedException("The demo is read-only");
  }
}
