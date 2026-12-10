package com.masterblastermedia.resolveops.shared;

import java.util.List;

public record PageResponse<T>(List<T> items, long total, int page, int size) {
  public static void validate(int page, int size) {
    if (page < 0 || page > 10000 || size < 1 || size > 100)
      throw BusinessException.invalid(
          "Page must be non-negative and size must be between 1 and 100");
  }
}
