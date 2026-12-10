package com.masterblastermedia.resolveops.security;

import jakarta.servlet.*;
import jakarta.servlet.http.*;
import java.io.IOException;
import java.util.UUID;
import org.springframework.web.filter.OncePerRequestFilter;

/** Generate correlation identifiers locally; never reflect an untrusted header. */
public class RequestSecurityFilter extends OncePerRequestFilter {
  @Override
  protected void doFilterInternal(
      HttpServletRequest request, HttpServletResponse response, FilterChain chain)
      throws ServletException, IOException {
    String id = UUID.randomUUID().toString();
    request.setAttribute("correlationId", id);
    response.setHeader("X-Correlation-ID", id);
    response.setHeader("Cache-Control", "no-store");
    chain.doFilter(request, response);
  }
}
