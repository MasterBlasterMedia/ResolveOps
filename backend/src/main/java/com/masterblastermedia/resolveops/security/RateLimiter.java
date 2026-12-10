package com.masterblastermedia.resolveops.security;

import com.masterblastermedia.resolveops.shared.BusinessException;
import java.util.List;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.data.redis.core.script.DefaultRedisScript;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;

@Component
public class RateLimiter {
  private final StringRedisTemplate redis;
  private static final DefaultRedisScript<Long> SCRIPT =
      new DefaultRedisScript<>(
          "local n=redis.call('INCR',KEYS[1]); if n==1 then redis.call('EXPIRE',KEYS[1],ARGV[1])"
              + " end; return n",
          Long.class);

  public RateLimiter(StringRedisTemplate redis) {
    this.redis = redis;
  }

  public void check(String key, int limit, int seconds) {
    Long count = redis.execute(SCRIPT, List.of("rate:" + key), String.valueOf(seconds));
    if (count == null || count > limit)
      throw new BusinessException(
          HttpStatus.TOO_MANY_REQUESTS, "Too many attempts. Please try again later.");
  }
}
