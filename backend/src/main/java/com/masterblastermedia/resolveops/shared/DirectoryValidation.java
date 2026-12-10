package com.masterblastermedia.resolveops.shared;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Component;

@Component
public class DirectoryValidation {
  private final JdbcTemplate jdbc;

  public DirectoryValidation(JdbcTemplate jdbc) {
    this.jdbc = jdbc;
  }

  public void activeUser(Long id, boolean staff) {
    if (id == null) return;
    Long count =
        jdbc.queryForObject(
            "SELECT count(*) FROM users WHERE id=? AND active AND role<>'DEMO' AND (?=false OR role"
                + " IN ('ADMIN','MANAGER','TECHNICIAN'))",
            Long.class,
            id,
            staff);
    if (count == null || count == 0)
      throw BusinessException.invalid("Select an active " + (staff ? "staff member" : "employee"));
  }

  public void department(long id) {
    if (!Boolean.TRUE.equals(
        jdbc.queryForObject(
            "SELECT EXISTS(SELECT 1 FROM departments WHERE id=?)", Boolean.class, id)))
      throw BusinessException.invalid("Department does not exist");
  }

  public void changed(int rows) {
    if (rows != 1) throw BusinessException.conflict("Record changed. Refresh before saving.");
  }
}
