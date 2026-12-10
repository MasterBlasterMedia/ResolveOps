package com.masterblastermedia.resolveops.notification;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;

@Service
public class NotificationService {
  private final JdbcTemplate jdbc;

  public NotificationService(JdbcTemplate jdbc) {
    this.jdbc = jdbc;
  }

  public void send(Long user, String title, String message, String link, String key) {
    if (user != null)
      jdbc.update(
          "INSERT INTO notifications(recipient_id,title,message,link,deduplication_key) VALUES"
              + " (?,?,?,?,?) ON CONFLICT(deduplication_key) DO NOTHING",
          user,
          title,
          message,
          link,
          key);
  }
}
