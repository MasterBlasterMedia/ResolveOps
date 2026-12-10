package com.masterblastermedia.resolveops.shared;

import jakarta.servlet.http.HttpServletRequest;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.*;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.orm.ObjectOptimisticLockingFailureException;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.method.annotation.MethodArgumentTypeMismatchException;

@RestControllerAdvice
public class ApiExceptionHandler {
  @ExceptionHandler(BusinessException.class)
  ProblemDetail business(BusinessException e, HttpServletRequest r) {
    return problem(e.status(), e.getMessage(), r);
  }

  @ExceptionHandler(AccessDeniedException.class)
  ProblemDetail forbidden(AccessDeniedException e, HttpServletRequest r) {
    return problem(HttpStatus.FORBIDDEN, "You do not have permission for this action", r);
  }

  @ExceptionHandler({
    ObjectOptimisticLockingFailureException.class,
    DataIntegrityViolationException.class
  })
  ProblemDetail conflict(Exception e, HttpServletRequest r) {
    return problem(
        HttpStatus.CONFLICT,
        "The record changed or conflicts with existing data. Refresh and retry.",
        r);
  }

  @ExceptionHandler(MethodArgumentNotValidException.class)
  ProblemDetail validation(MethodArgumentNotValidException e, HttpServletRequest r) {
    var p = problem(HttpStatus.BAD_REQUEST, "Please correct the highlighted fields", r);
    p.setProperty(
        "errors",
        e.getBindingResult().getFieldErrors().stream()
            .map(f -> f.getField() + ": " + f.getDefaultMessage())
            .toList());
    return p;
  }

  @ExceptionHandler({
    HttpMessageNotReadableException.class,
    MethodArgumentTypeMismatchException.class,
    java.time.DateTimeException.class,
    IllegalArgumentException.class
  })
  ProblemDetail malformed(Exception e, HttpServletRequest r) {
    return problem(HttpStatus.BAD_REQUEST, "Invalid request value", r);
  }

  @ExceptionHandler({
    org.springframework.dao.DataAccessResourceFailureException.class,
    org.springframework.transaction.CannotCreateTransactionException.class,
    org.springframework.dao.QueryTimeoutException.class
  })
  ProblemDetail unavailable(Exception e, HttpServletRequest r) {
    return problem(
        HttpStatus.SERVICE_UNAVAILABLE, "Service temporarily unavailable. Please retry.", r);
  }

  private ProblemDetail problem(HttpStatus status, String detail, HttpServletRequest r) {
    var p = ProblemDetail.forStatusAndDetail(status, detail);
    p.setProperty("correlationId", r.getAttribute("correlationId"));
    return p;
  }
}
