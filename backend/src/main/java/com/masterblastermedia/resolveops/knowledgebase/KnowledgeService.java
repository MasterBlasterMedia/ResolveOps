package com.masterblastermedia.resolveops.knowledgebase;

import com.masterblastermedia.resolveops.audit.AuditService;
import com.masterblastermedia.resolveops.security.CurrentUser;
import com.masterblastermedia.resolveops.shared.*;
import jakarta.validation.constraints.*;
import java.util.*;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class KnowledgeService {
  private final JdbcTemplate jdbc;
  private final CurrentUser current;
  private final AuditService audit;
  private final DirectoryValidation directory;

  public KnowledgeService(
      JdbcTemplate jdbc, CurrentUser current, AuditService audit, DirectoryValidation directory) {
    this.jdbc = jdbc;
    this.current = current;
    this.audit = audit;
    this.directory = directory;
  }

  public enum Status {
    DRAFT,
    PUBLISHED
  }

  public record Input(
      @NotBlank @Size(max = 180) String title,
      @NotBlank @Size(max = 30000) String body,
      @NotBlank @Size(max = 60) String category,
      @Size(max = 300) String tags,
      @NotNull Status status,
      @Min(0) long version) {}

  public PageResponse<Map<String, Object>> list(String search, int page, int size) {
    PageResponse.validate(page, size);
    boolean staff = current.get().getRole().staff();
    if (search.length() > 180) throw BusinessException.invalid("Search is too long");
    String term = "%" + search.replace("!", "!!").replace("%", "!%").replace("_", "!_") + "%";
    return new PageResponse<>(
        jdbc.queryForList(
            "SELECT"
                + " k.id,k.title,k.body,k.category,k.tags,k.status,k.author_id,k.version,k.updated_at,u.display_name"
                + " AS author_name FROM knowledge_articles k JOIN users u ON u.id=k.author_id WHERE"
                + " (? OR k.status='PUBLISHED') AND (k.title||' '||k.body||' '||k.tags) ILIKE ?"
                + " ESCAPE '!' ORDER BY k.updated_at DESC LIMIT ? OFFSET ?",
            staff,
            term,
            size,
            page * size),
        jdbc.queryForObject(
            "SELECT count(*) FROM knowledge_articles WHERE (? OR status='PUBLISHED') AND (title||'"
                + " '||body||' '||tags) ILIKE ? ESCAPE '!'",
            Long.class,
            staff,
            term),
        page,
        size);
  }

  public Map<String, Object> get(long id) {
    return jdbc
        .queryForList(
            "SELECT * FROM knowledge_articles WHERE id=? AND (? OR status='PUBLISHED')",
            id,
            current.get().getRole().staff())
        .stream()
        .findFirst()
        .orElseThrow(BusinessException::notFound);
  }

  @Transactional
  public Map<String, Object> save(Long id, Input input) {
    current.requireStaff();
    var actor = current.get();
    if (input.status() == Status.PUBLISHED) current.requireManager();
    if (id == null)
      id =
          jdbc.queryForObject(
              "INSERT INTO knowledge_articles(title,body,category,tags,status,author_id) VALUES"
                  + " (?,?,?,?,?,?) RETURNING id",
              Long.class,
              input.title(),
              input.body(),
              input.category(),
              Objects.toString(input.tags(), ""),
              input.status().name(),
              actor.getId());
    else {
      var old = get(id);
      if (!actor.getRole().manager()
          && (!Objects.equals(((Number) old.get("author_id")).longValue(), actor.getId())
              || old.get("status").equals("PUBLISHED")))
        throw new org.springframework.security.access.AccessDeniedException(
            "Only the draft author or a manager may edit");
      directory.changed(
          jdbc.update(
              "UPDATE knowledge_articles SET"
                  + " title=?,body=?,category=?,tags=?,status=?,version=version+1,updated_at=now()"
                  + " WHERE id=? AND version=?",
              input.title(),
              input.body(),
              input.category(),
              Objects.toString(input.tags(), ""),
              input.status().name(),
              id,
              input.version()));
    }
    var saved = get(id);
    jdbc.update(
        "INSERT INTO article_versions(article_id,version,title,body,author_id) VALUES (?,?,?,?,?)",
        id,
        saved.get("version"),
        input.title(),
        input.body(),
        actor.getId());
    audit.record(actor.getId(), "article", id, "SAVED", input.status().name());
    return saved;
  }

  public List<Map<String, Object>> versions(long id) {
    current.requireStaff();
    get(id);
    return jdbc.queryForList(
        "SELECT version,title,body,author_id,created_at FROM article_versions WHERE article_id=?"
            + " ORDER BY version DESC LIMIT 100",
        id);
  }

  @Transactional
  public void link(long id, long ticketId) {
    current.requireStaff();
    get(id);
    if (!Boolean.TRUE.equals(
        jdbc.queryForObject(
            "SELECT EXISTS(SELECT 1 FROM tickets WHERE id=?)", Boolean.class, ticketId)))
      throw BusinessException.notFound();
    jdbc.update(
        "INSERT INTO ticket_articles(ticket_id,article_id) VALUES (?,?) ON CONFLICT DO NOTHING",
        ticketId,
        id);
    audit.record(current.get().getId(), "ticket", ticketId, "ARTICLE_LINKED", "Article " + id);
  }
}
