package com.masterblastermedia.resolveops.configuration;

import java.util.*;
import javax.sql.DataSource;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.core.io.ClassPathResource;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.datasource.DataSourceUtils;
import org.springframework.jdbc.datasource.init.ScriptUtils;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

@Component
public class DemoDataInitializer implements ApplicationRunner {
  private final JdbcTemplate jdbc;
  private final DataSource dataSource;
  private final PasswordEncoder encoder;
  private final boolean enabled;
  private final String email;
  private final String password;

  public DemoDataInitializer(
      JdbcTemplate jdbc,
      DataSource dataSource,
      PasswordEncoder encoder,
      @Value("${resolveops.seed-enabled}") boolean enabled,
      @Value("${resolveops.admin-email}") String email,
      @Value("${resolveops.admin-password}") String password) {
    this.jdbc = jdbc;
    this.dataSource = dataSource;
    this.encoder = encoder;
    this.enabled = enabled;
    this.email = email;
    this.password = password;
  }

  @Override
  @Transactional
  public void run(ApplicationArguments args) {
    jdbc.execute("SELECT pg_advisory_xact_lock(812030)");
    if (enabled && jdbc.queryForObject("SELECT count(*) FROM departments", Long.class) == 0) {
      var connection = DataSourceUtils.getConnection(dataSource);
      try {
        ScriptUtils.executeSqlScript(connection, new ClassPathResource("demo-data.sql"));
      } finally {
        DataSourceUtils.releaseConnection(connection, dataSource);
      }
      jdbc.update("UPDATE users SET password_hash=?", encoder.encode(UUID.randomUUID().toString()));
    }
    if (!password.isBlank()) {
      if (password.length() < 14 || password.length() > 72)
        throw new IllegalStateException("ADMIN_PASSWORD must be 14–72 characters");
      if (jdbc.queryForObject("SELECT count(*) FROM departments", Long.class) == 0)
        jdbc.update("INSERT INTO departments(name) VALUES ('IT Operations')");
      jdbc.update(
          "INSERT INTO users(email,display_name,password_hash,role,department_id) SELECT ?,?,?,"
              + " 'ADMIN',min(id) FROM departments ON CONFLICT(email) DO NOTHING",
          email.toLowerCase(Locale.ROOT),
          "Local Administrator",
          encoder.encode(password));
    }
  }
}
