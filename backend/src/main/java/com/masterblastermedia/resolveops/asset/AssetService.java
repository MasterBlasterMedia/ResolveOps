package com.masterblastermedia.resolveops.asset;

import com.masterblastermedia.resolveops.audit.AuditService;
import com.masterblastermedia.resolveops.security.CurrentUser;
import com.masterblastermedia.resolveops.shared.*;
import com.masterblastermedia.resolveops.user.Role;
import jakarta.validation.constraints.*;
import java.time.LocalDate;
import java.util.*;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class AssetService {
  private final JdbcTemplate jdbc;
  private final CurrentUser current;
  private final AuditService audit;
  private final DirectoryValidation directory;

  public AssetService(
      JdbcTemplate jdbc, CurrentUser current, AuditService audit, DirectoryValidation directory) {
    this.jdbc = jdbc;
    this.current = current;
    this.audit = audit;
    this.directory = directory;
  }

  public enum Type {
    DESKTOP,
    LAPTOP,
    SERVER,
    NETWORK,
    MOBILE,
    LICENSE,
    PERIPHERAL
  }

  public enum Status {
    AVAILABLE,
    ASSIGNED,
    MAINTENANCE,
    RETIRED
  }

  public record Input(
      @NotBlank @Size(max = 40) String assetTag,
      @NotNull Type type,
      @NotBlank @Size(max = 100) String manufacturer,
      @NotBlank @Size(max = 100) String model,
      @NotBlank @Size(max = 100) String serialNumber,
      Long assignedUserId,
      @Positive long departmentId,
      @NotNull LocalDate purchaseDate,
      LocalDate warrantyExpiration,
      @NotNull Status status,
      @Min(0) long version,
      @Size(max = 1000) String maintenanceNote) {}

  private static final String SELECT =
      "SELECT a.*,u.display_name AS assigned_name,d.name AS department_name FROM assets a LEFT JOIN"
          + " users u ON u.id=a.assigned_user_id JOIN departments d ON d.id=a.department_id ";

  public PageResponse<Map<String, Object>> list(String search, String status, int page, int size) {
    PageResponse.validate(page, size);
    var actor = current.get();
    if (search.length() > 180) throw BusinessException.invalid("Search too long");
    String where =
        "WHERE (lower(a.asset_tag||' '||a.manufacturer||' '||a.model) LIKE lower(?) ESCAPE '!' )"
            + " AND (?='' OR a.status=?) AND (? OR a.assigned_user_id=?)";
    Object[] args = {
      "%" + search.replace("!", "!!").replace("%", "!%").replace("_", "!_") + "%",
      status,
      status,
      actor.getRole() != Role.EMPLOYEE,
      actor.getId()
    };
    var queryArgs = new ArrayList<>(Arrays.asList(args));
    queryArgs.add(size);
    queryArgs.add(page * size);
    return new PageResponse<>(
        jdbc.queryForList(
            SELECT + where + " ORDER BY a.id DESC LIMIT ? OFFSET ?", queryArgs.toArray()),
        jdbc.queryForObject("SELECT count(*) FROM assets a " + where, Long.class, args),
        page,
        size);
  }

  public Map<String, Object> get(long id) {
    var actor = current.get();
    return jdbc
        .queryForList(
            SELECT + "WHERE a.id=? AND (? OR a.assigned_user_id=?)",
            id,
            actor.getRole() != Role.EMPLOYEE,
            actor.getId())
        .stream()
        .findFirst()
        .orElseThrow(BusinessException::notFound);
  }

  @Transactional
  public Map<String, Object> save(Long id, Input input) {
    current.requireStaff();
    directory.department(input.departmentId());
    directory.activeUser(input.assignedUserId(), false);
    if ((input.status() == Status.ASSIGNED) != (input.assignedUserId() != null))
      throw BusinessException.invalid("Only assigned assets must have an employee");
    if (input.warrantyExpiration() != null
        && input.warrantyExpiration().isBefore(input.purchaseDate()))
      throw BusinessException.invalid("Warranty cannot expire before purchase");
    if (id == null) {
      id =
          jdbc.queryForObject(
              "INSERT INTO"
                  + " assets(asset_tag,type,manufacturer,model,serial_number,assigned_user_id,department_id,purchase_date,warranty_expiration,status)"
                  + " VALUES (?,?,?,?,?,?,?,?,?,?) RETURNING id",
              Long.class,
              input.assetTag(),
              input.type().name(),
              input.manufacturer(),
              input.model(),
              input.serialNumber(),
              input.assignedUserId(),
              input.departmentId(),
              input.purchaseDate(),
              input.warrantyExpiration(),
              input.status().name());
    } else {
      var old = get(id);
      if (old.get("status").equals("RETIRED"))
        throw BusinessException.conflict(
            "Retired assets retain their history and cannot be reassigned");
      directory.changed(
          jdbc.update(
              "UPDATE assets SET"
                  + " asset_tag=?,type=?,manufacturer=?,model=?,serial_number=?,assigned_user_id=?,department_id=?,purchase_date=?,warranty_expiration=?,status=?,version=version+1,updated_at=now()"
                  + " WHERE id=? AND version=?",
              input.assetTag(),
              input.type().name(),
              input.manufacturer(),
              input.model(),
              input.serialNumber(),
              input.assignedUserId(),
              input.departmentId(),
              input.purchaseDate(),
              input.warrantyExpiration(),
              input.status().name(),
              id,
              input.version()));
    }
    audit.record(
        current.get().getId(),
        "asset",
        id,
        "SAVED",
        "Status: "
            + input.status()
            + "; employee: "
            + input.assignedUserId()
            + "; "
            + Objects.toString(input.maintenanceNote(), ""));
    return get(id);
  }

  public List<Map<String, Object>> history(long id) {
    get(id);
    return jdbc.queryForList(
        "SELECT action,detail,created_at FROM audit_events WHERE resource_type='asset' AND"
            + " resource_id=? ORDER BY created_at DESC LIMIT 200",
        id);
  }
}
