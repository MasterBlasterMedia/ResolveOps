package com.masterblastermedia.resolveops;

import static org.junit.jupiter.api.Assertions.*;

import com.masterblastermedia.resolveops.ticket.SlaMonitor;
import java.net.*;
import java.net.http.*;
import java.util.*;
import org.junit.jupiter.api.*;
import org.springframework.boot.builder.SpringApplicationBuilder;
import org.springframework.context.ConfigurableApplicationContext;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.testcontainers.containers.GenericContainer;
import org.testcontainers.containers.PostgreSQLContainer;
import org.testcontainers.junit.jupiter.*;
import tools.jackson.databind.*;
import tools.jackson.databind.json.JsonMapper;

@Testcontainers
class PlatformIT {
  static final String PASSWORD = UUID.randomUUID().toString();

  @Container
  static PostgreSQLContainer<?> postgres =
      new PostgreSQLContainer<>(
          "postgres@sha256:4239b4eefbca93fc6c8acc998198c6fdccfdf74d1c05f4aebf882998bdc01411");

  @Container
  static GenericContainer<?> redisContainer =
      new GenericContainer<>(
              "redis@sha256:2bde1a2433be5f310d1be735ac9024348caee9e03de84e20f17bc324d8c04177")
          .withExposedPorts(6379);

  static ConfigurableApplicationContext context;
  static int port;
  static JdbcTemplate jdbc;
  static PasswordEncoder passwords;
  static StringRedisTemplate redis;
  static SlaMonitor monitor;

  // Spring 7's test extension requires JUnit 6. Boot the actual HTTP application
  // explicitly to retain the requested JUnit 5 API with the current Boot runtime.
  @BeforeAll
  static void startApplication() {
    context =
        new SpringApplicationBuilder(ResolveOpsApplication.class)
            .run(
                "--server.port=0",
                "--spring.datasource.url=" + postgres.getJdbcUrl(),
                "--spring.datasource.username=" + postgres.getUsername(),
                "--spring.datasource.password=" + postgres.getPassword(),
                "--spring.data.redis.host=" + redisContainer.getHost(),
                "--spring.data.redis.port=" + redisContainer.getMappedPort(6379),
                "--resolveops.admin-email=admin@example.test",
                "--resolveops.admin-password=" + PASSWORD);
    port = Integer.parseInt(context.getEnvironment().getRequiredProperty("local.server.port"));
    jdbc = context.getBean(JdbcTemplate.class);
    passwords = context.getBean(PasswordEncoder.class);
    redis = context.getBean(StringRedisTemplate.class);
    monitor = context.getBean(SlaMonitor.class);
  }

  @AfterAll
  static void stopApplication() {
    if (context != null) context.close();
  }

  final ObjectMapper mapper = JsonMapper.builder().build();

  @BeforeEach
  void prepare() {
    try (var connection = Objects.requireNonNull(redis.getConnectionFactory()).getConnection()) {
      connection.serverCommands().flushDb();
    }
    jdbc.update(
        "UPDATE users SET password_hash=?,active=true WHERE id IN (1,4,14,15)",
        passwords.encode(PASSWORD));
  }

  class Client {
    final CookieManager cookies = new CookieManager(null, CookiePolicy.ACCEPT_ALL);
    final HttpClient http = HttpClient.newBuilder().cookieHandler(cookies).build();
    String token;

    HttpResponse<String> request(String method, String path, Object body, boolean protect)
        throws Exception {
      if (protect && token == null) csrf();
      var builder =
          HttpRequest.newBuilder(URI.create("http://localhost:" + port + "/api/v1" + path));
      if (protect) builder.header("X-CSRF-TOKEN", token);
      if (body != null) builder.header("Content-Type", "application/json");
      return http.send(
          builder
              .method(
                  method,
                  body == null
                      ? HttpRequest.BodyPublishers.noBody()
                      : HttpRequest.BodyPublishers.ofString(mapper.writeValueAsString(body)))
              .build(),
          HttpResponse.BodyHandlers.ofString());
    }

    void csrf() throws Exception {
      token =
          mapper.readTree(request("GET", "/auth/csrf", null, false).body()).get("token").asString();
    }

    void login(String email) throws Exception {
      assertEquals(
          200,
          request("POST", "/auth/login", Map.of("email", email, "password", PASSWORD), true)
              .statusCode());
      csrf();
    }

    void demo() throws Exception {
      assertEquals(200, request("POST", "/auth/demo", null, true).statusCode());
      csrf();
    }

    JsonNode get(String path) throws Exception {
      var response = request("GET", path, null, false);
      assertEquals(200, response.statusCode(), response.body());
      return mapper.readTree(response.body());
    }

    JsonNode write(String path, String method, Object body, int expected) throws Exception {
      var response = request(method, path, body, true);
      assertEquals(expected, response.statusCode(), response.body());
      return response.body().isBlank() ? mapper.nullNode() : mapper.readTree(response.body());
    }
  }

  Map<String, Object> newTicket() {
    return Map.of(
        "title",
        "Integration test request",
        "description",
        "A realistic support request for integration validation",
        "category",
        "Software",
        "priority",
        "MEDIUM");
  }

  Map<String, Object> update(JsonNode ticket, String status) {
    Map<String, Object> body = new LinkedHashMap<>();
    for (String key : List.of("title", "description", "category", "priority", "resolution"))
      body.put(key, ticket.get(key).asString());
    body.put("version", ticket.get("version").asLong());
    body.put("status", status);
    body.put("assigneeId", 4);
    body.put(
        "resolution",
        status.equals("RESOLVED")
            ? "Verified recovery with requester"
            : ticket.get("resolution").asString());
    return body;
  }

  @Test
  void migrationsAndSeedHaveExpectedRelations() {
    assertEquals(
        10, jdbc.queryForObject("SELECT count(*) FROM departments WHERE id<=10", Integer.class));
    assertEquals(
        200,
        jdbc.queryForObject(
            "SELECT count(*) FROM assets WHERE asset_tag LIKE 'RO-%'", Integer.class));
    assertTrue(jdbc.queryForObject("SELECT count(*) FROM tickets", Integer.class) >= 500);
    assertEquals(
        30,
        jdbc.queryForObject("SELECT count(*) FROM knowledge_articles WHERE id<=30", Integer.class));
    assertEquals(
        0,
        jdbc.queryForObject(
            "SELECT count(*) FROM users WHERE password_hash='!unusable'", Integer.class));
  }

  @Test
  void dashboardCountsOldOutstandingTicketsAndTodaysResolutions() throws Exception {
    Client c = new Client();
    c.demo();
    var metrics = c.get("/dashboard").get("metrics");
    assertEquals(
        jdbc.queryForObject(
            "SELECT count(*) FROM tickets WHERE status NOT IN ('RESOLVED','CLOSED')", Long.class),
        metrics.get("open_tickets").asLong());
    assertEquals(
        jdbc.queryForObject(
            "SELECT count(*) FROM tickets WHERE resolved_at>=date_trunc('day',now() AT TIME ZONE"
                + " 'UTC') AT TIME ZONE 'UTC'",
            Long.class),
        metrics.get("resolved_today").asLong());
    assertTrue(
        jdbc.queryForObject(
                "SELECT count(*) FROM tickets WHERE status='OPEN' AND created_at<now()-interval '31"
                    + " days'",
                Integer.class)
            > 0);
  }

  @Test
  void reopenedEditsPreserveResponseAndCompletedTicketsRejectEscalation() throws Exception {
    Client c = new Client();
    c.login("admin@example.test");
    var ticket = c.write("/tickets", "POST", newTicket(), 201);
    long id = ticket.get("id").asLong();
    ticket = c.write("/tickets/" + id, "PUT", update(ticket, "IN_PROGRESS"), 200);
    ticket = c.write("/tickets/" + id, "PUT", update(ticket, "RESOLVED"), 200);
    assertEquals(
        409,
        c.request(
                "POST",
                "/tickets/" + id + "/escalate",
                Map.of("version", ticket.get("version").asLong()),
                true)
            .statusCode());
    ticket = c.write("/tickets/" + id, "PUT", update(ticket, "REOPENED"), 200);
    // Compare persisted timestamps on both sides: PostgreSQL rounds nanoseconds to microseconds.
    ticket = c.get("/tickets/" + id);
    var responded = ticket.get("respondedAt");
    ticket = c.write("/tickets/" + id, "PUT", update(ticket, "REOPENED"), 200);
    assertEquals(responded, ticket.get("respondedAt"));
  }

  @Test
  void ticketCsvHonorsAssignmentFilter() throws Exception {
    Client c = new Client();
    c.login("employee004@example.test");
    var export = c.request("GET", "/tickets/export?mine=true&sort=title", null, false);
    assertEquals(200, export.statusCode());
    var expected = c.get("/tickets?mine=true&sort=title&size=100").get("items");
    assertEquals(expected.size() + 1, export.body().lines().count());
    for (var ticket : expected)
      assertTrue(export.body().contains("\"" + ticket.get("id").asLong() + "\","));
  }

  @Test
  void literalSearchAndBoundedInputAreConsistent() throws Exception {
    Client c = new Client();
    c.demo();
    assertEquals(0, c.get("/incidents?search=%25").get("total").asInt());
    assertEquals(0, c.get("/knowledge-articles?search=%25").get("total").asInt());
    assertEquals(
        400, c.request("GET", "/incidents?search=" + "a".repeat(181), null, false).statusCode());
    assertEquals(
        400,
        c.request("GET", "/knowledge-articles?search=" + "a".repeat(181), null, false)
            .statusCode());
  }

  @Test
  void invalidTimezoneReturnsClientError() throws Exception {
    Client c = new Client();
    c.login("admin@example.test");
    assertEquals(
        400,
        c.request(
                "PUT",
                "/sla-policies/LOW",
                Map.of(
                    "responseMinutes",
                    10,
                    "resolutionMinutes",
                    20,
                    "escalationMinutes",
                    5,
                    "timezone",
                    "Invalid/Timezone",
                    "businessStart",
                    9,
                    "businessEnd",
                    17,
                    "businessDaysOnly",
                    true,
                    "holidays",
                    List.of()),
                true)
            .statusCode());
  }

  @Test
  void simultaneousUpdatesHaveExactlyOneWinner() throws Exception {
    Client c = new Client();
    c.login("admin@example.test");
    var ticket = c.write("/tickets", "POST", newTicket(), 201);
    var path = "/tickets/" + ticket.get("id").asLong();
    var body = update(ticket, "ASSIGNED");
    var start = new java.util.concurrent.CountDownLatch(1);
    try (var executor = java.util.concurrent.Executors.newVirtualThreadPerTaskExecutor()) {
      var tasks = new ArrayList<java.util.concurrent.Future<Integer>>();
      for (int i = 0; i < 2; i++)
        tasks.add(
            executor.submit(
                () -> {
                  start.await();
                  return c.request("PUT", path, body, true).statusCode();
                }));
      start.countDown();
      var codes = new ArrayList<Integer>();
      for (var task : tasks) codes.add(task.get());
      Collections.sort(codes);
      assertEquals(List.of(200, 409), codes);
    }
    assertEquals(
        1,
        jdbc.queryForObject(
            "SELECT count(*) FROM audit_events WHERE resource_type='ticket' AND resource_id=? AND"
                + " action='UPDATED'",
            Integer.class,
            ticket.get("id").asLong()));
  }

  @Test
  void expiredServerSessionCannotReadRecords() throws Exception {
    Client c = new Client();
    c.demo();
    for (String key : Objects.requireNonNull(redis.keys("spring:session:sessions:*")))
      redis.delete(key);
    assertEquals(401, c.request("GET", "/tickets", null, false).statusCode());
  }

  @Test
  void csrfIsRequiredEvenForLogin() throws Exception {
    assertEquals(403, new Client().request("POST", "/auth/demo", null, false).statusCode());
  }

  @Test
  void unauthenticatedDataAccessIsRejected() throws Exception {
    assertEquals(401, new Client().request("GET", "/tickets", null, false).statusCode());
  }

  @Test
  void demoReadsButCannotMutateAnyDomain() throws Exception {
    Client c = new Client();
    c.demo();
    assertTrue(c.get("/tickets").get("total").asInt() >= 500);
    assertEquals(403, c.request("POST", "/tickets", newTicket(), true).statusCode());
    assertEquals(403, c.request("POST", "/notifications/1/read", null, true).statusCode());
    assertEquals(403, c.request("GET", "/audit-events", null, false).statusCode());
    assertFalse(c.get("/knowledge-articles").get("items").toString().contains("DRAFT"));
  }

  @Test
  void employeeCannotAccessAnotherEmployeesTicketOrReports() throws Exception {
    Client c = new Client();
    c.login("employee014@example.test");
    var own = c.write("/tickets", "POST", newTicket(), 201);
    Client other = new Client();
    other.login("employee015@example.test");
    assertEquals(
        404, other.request("GET", "/tickets/" + own.get("id").asLong(), null, false).statusCode());
    assertEquals(
        403,
        other.request("GET", "/reports?from=2026-01-01&to=2026-12-31", null, false).statusCode());
    var list = other.get("/tickets");
    for (var t : list.get("items")) assertEquals(15, t.get("requesterId").asInt());
  }

  @Test
  void ticketLifecycleConcurrencyHistoryAndNotifications() throws Exception {
    Client c = new Client();
    c.login("admin@example.test");
    var ticket = c.write("/tickets", "POST", newTicket(), 201);
    long id = ticket.get("id").asLong();
    var stale = update(ticket, "ASSIGNED");
    ticket = c.write("/tickets/" + id, "PUT", stale, 200);
    assertEquals(409, c.request("PUT", "/tickets/" + id, stale, true).statusCode());
    ticket = c.write("/tickets/" + id, "PUT", update(ticket, "IN_PROGRESS"), 200);
    c.write(
        "/tickets/" + id + "/comments",
        "POST",
        Map.of("body", "Investigating", "internal", false),
        201);
    ticket = c.write("/tickets/" + id, "PUT", update(ticket, "RESOLVED"), 200);
    assertFalse(ticket.get("resolvedAt").isNull());
    ticket = c.write("/tickets/" + id, "PUT", update(ticket, "CLOSED"), 200);
    ticket = c.write("/tickets/" + id, "PUT", update(ticket, "REOPENED"), 200);
    assertTrue(ticket.get("resolvedAt").isNull());
    assertTrue(c.get("/tickets/" + id + "/history").size() >= 6);
    assertTrue(
        jdbc.queryForObject(
                "SELECT count(*) FROM notifications WHERE link=?", Integer.class, "/tickets/" + id)
            > 0);
  }

  @Test
  void internalCommentsNeverLeakToEmployee() throws Exception {
    Client employee = new Client();
    employee.login("employee014@example.test");
    long id = employee.write("/tickets", "POST", newTicket(), 201).get("id").asLong();
    Client admin = new Client();
    admin.login("admin@example.test");
    admin.write(
        "/tickets/" + id + "/comments",
        "POST",
        Map.of("body", "Staff-only sensitive diagnosis", "internal", true),
        201);
    assertEquals(0, employee.get("/tickets/" + id + "/comments").size());
    assertFalse(employee.get("/tickets/" + id + "/history").toString().contains("INTERNAL_NOTE"));
    assertEquals(
        403,
        employee
            .request(
                "POST",
                "/tickets/" + id + "/comments",
                Map.of("body", "Attempt", "internal", true),
                true)
            .statusCode());
  }

  @Test
  void invalidTransitionAndOverpostingAreRejected() throws Exception {
    Client c = new Client();
    c.login("admin@example.test");
    var ticket = c.write("/tickets", "POST", newTicket(), 201);
    assertEquals(
        409,
        c.request("PUT", "/tickets/" + ticket.get("id").asLong(), update(ticket, "CLOSED"), true)
            .statusCode());
    Map<String, Object> body = new HashMap<>(newTicket());
    body.put("requesterId", 15);
    assertEquals(400, c.request("POST", "/tickets", body, true).statusCode());
    assertEquals(400, c.request("GET", "/tickets?size=500", null, false).statusCode());
  }

  @Test
  void assetAssignmentAuditAndStaleWrites() throws Exception {
    Client c = new Client();
    c.login("admin@example.test");
    var asset = c.get("/assets/4");
    Map<String, Object> body = new LinkedHashMap<>();
    body.put("assetTag", asset.get("asset_tag").asString());
    body.put("type", asset.get("type").asString());
    body.put("manufacturer", asset.get("manufacturer").asString());
    body.put("model", asset.get("model").asString());
    body.put("serialNumber", asset.get("serial_number").asString());
    body.put("assignedUserId", 14);
    body.put("departmentId", 1);
    body.put("purchaseDate", "2025-01-01");
    body.put("warrantyExpiration", "2028-01-01");
    body.put("status", "ASSIGNED");
    body.put("version", asset.get("version").asLong());
    body.put("maintenanceNote", "Assigned after inspection");
    var saved = c.write("/assets/4", "PUT", body, 200);
    assertEquals(14, saved.get("assigned_user_id").asInt());
    assertEquals(409, c.request("PUT", "/assets/4", body, true).statusCode());
    assertFalse(c.get("/assets/4/history").isEmpty());
  }

  @Test
  void incidentEscalationIsTransactional() throws Exception {
    Client c = new Client();
    c.login("admin@example.test");
    var incident =
        c.write(
            "/incidents",
            "POST",
            Map.of(
                "title",
                "Integration network outage",
                "description",
                "Elevated error rates observed",
                "severity",
                "HIGH",
                "status",
                "INVESTIGATING",
                "ownerId",
                4,
                "affectedSystems",
                "VPN",
                "version",
                0),
            201);
    long id = incident.get("id").asLong();
    c.write("/incidents/" + id + "/escalate", "POST", Map.of("version", 0), 200);
    assertEquals("CRITICAL", c.get("/incidents/" + id).get("severity").asString());
    assertEquals(
        409,
        c.request(
                "POST",
                "/incidents/" + id + "/tickets",
                Map.of("ticketId", 999999, "ticketVersion", 0),
                true)
            .statusCode());
    assertEquals(
        0,
        jdbc.queryForObject(
            "SELECT count(*) FROM audit_events WHERE resource_type='incident' AND resource_id=? AND"
                + " action='TICKET_LINKED'",
            Integer.class,
            id));
  }

  @Test
  void articlePublishingPreservesVersions() throws Exception {
    Client c = new Client();
    c.login("admin@example.test");
    var body =
        new HashMap<String, Object>(
            Map.of(
                "title",
                "Integration knowledge article",
                "body",
                "Plain text <script>alert(1)</script> is never rendered as HTML",
                "category",
                "Security",
                "tags",
                "testing",
                "status",
                "DRAFT",
                "version",
                0));
    long id = c.write("/knowledge-articles", "POST", body, 201).get("id").asLong();
    Client demo = new Client();
    demo.demo();
    assertEquals(404, demo.request("GET", "/knowledge-articles/" + id, null, false).statusCode());
    body.put("status", "PUBLISHED");
    c.write("/knowledge-articles/" + id, "PUT", body, 200);
    assertEquals(2, c.get("/knowledge-articles/" + id + "/versions").size());
    assertEquals("PUBLISHED", demo.get("/knowledge-articles/" + id).get("status").asString());
  }

  @Test
  void passwordResetIsSingleUseAndRevokesSessions() throws Exception {
    Client employee = new Client();
    employee.login("employee014@example.test");
    Client admin = new Client();
    admin.login("admin@example.test");
    String token =
        admin.write("/auth/password-reset/issue/14", "POST", null, 200).get("token").asString();
    Map<String, String> payload = Map.of("token", token, "password", UUID.randomUUID().toString());
    new Client().write("/auth/password-reset/complete", "POST", payload, 204);
    assertEquals(403, employee.request("GET", "/tickets", null, false).statusCode());
    assertEquals(
        400,
        new Client().request("POST", "/auth/password-reset/complete", payload, true).statusCode());
  }

  @Test
  void deactivatedAccountsLoseAccessImmediately() throws Exception {
    Client c = new Client();
    c.login("employee015@example.test");
    jdbc.update("UPDATE users SET active=false WHERE id=15");
    assertEquals(403, c.request("GET", "/tickets", null, false).statusCode());
  }

  @Test
  void slaEvaluationIsIdempotent() {
    long id =
        jdbc.queryForObject(
            "INSERT INTO"
                + " tickets(title,description,category,priority,status,requester_id,department_id,response_due_at,resolution_due_at)"
                + " VALUES ('Idempotence fixture','Overdue service"
                + " request','Software','CRITICAL','OPEN',14,1,now()-interval '1000"
                + " days',now()-interval '1000 days') RETURNING id",
            Long.class);
    monitor.evaluate();
    int count =
        jdbc.queryForObject(
            "SELECT count(*) FROM notifications WHERE link=? AND deduplication_key LIKE 'sla:%'",
            Integer.class, "/tickets/" + id);
    assertTrue(count > 0);
    monitor.evaluate();
    assertEquals(
        count,
        jdbc.queryForObject(
            "SELECT count(*) FROM notifications WHERE link=? AND deduplication_key LIKE 'sla:%'",
            Integer.class, "/tickets/" + id));
    assertEquals(
        1,
        jdbc.queryForObject(
            "SELECT count(*) FROM audit_events WHERE resource_type='ticket' AND resource_id=? AND"
                + " action='SLA_ESCALATED'",
            Integer.class,
            id));
  }

  @Test
  void reportingAggregatesMatchTheDatabase() throws Exception {
    Client c = new Client();
    c.demo();
    var report = c.get("/reports?from=2020-01-01&to=2021-01-01");
    assertEquals(0, report.get("metrics").get("open_tickets").asInt());
    assertEquals(
        jdbc.queryForObject("SELECT count(*) FROM assets WHERE status<>'RETIRED'", Integer.class),
        report.get("metrics").get("active_assets").asInt());
    assertEquals(
        400, c.request("GET", "/reports?from=2026-12-31&to=2026-01-01", null, false).statusCode());
  }

  @Test
  void sessionsLogoutAndCookiesAreProtected() throws Exception {
    Client c = new Client();
    var initial = c.request("GET", "/auth/csrf", null, false);
    assertTrue(
        initial.headers().firstValue("set-cookie").orElse("").toLowerCase().contains("httponly"));
    c.demo();
    c.write("/auth/logout", "POST", null, 204);
    assertEquals(401, c.request("GET", "/tickets", null, false).statusCode());
  }

  @Test
  void notificationOwnershipIsEnforced() throws Exception {
    Client c = new Client();
    c.login("employee014@example.test");
    assertEquals(404, c.request("POST", "/notifications/1/read", null, true).statusCode());
  }

  @Test
  void loginRateLimitIsEnforced() throws Exception {
    Client c = new Client();
    for (int i = 0; i < 10; i++)
      assertEquals(
          401,
          c.request(
                  "POST",
                  "/auth/login",
                  Map.of("email", "missing@example.test", "password", "incorrect"),
                  true)
              .statusCode());
    assertEquals(
        429,
        c.request(
                "POST",
                "/auth/login",
                Map.of("email", "missing@example.test", "password", "incorrect"),
                true)
            .statusCode());
  }

  @Test
  void accountAdministrationActivationAndRoleChanges() throws Exception {
    Client admin = new Client();
    admin.login("admin@example.test");
    String email = "new-" + UUID.randomUUID() + "@example.test";
    var input =
        new LinkedHashMap<String, Object>(
            Map.of(
                "email",
                email,
                "displayName",
                "New Synthetic Employee",
                "role",
                "EMPLOYEE",
                "departmentId",
                1,
                "active",
                false,
                "version",
                0));
    long id = admin.write("/users", "POST", input, 201).get("id").asLong();
    assertFalse(jdbc.queryForObject("SELECT active FROM users WHERE id=?", Boolean.class, id));
    input.put("active", true);
    input.put("role", "TECHNICIAN");
    admin.write("/users/" + id, "PUT", input, 200);
    assertEquals(
        "TECHNICIAN", jdbc.queryForObject("SELECT role FROM users WHERE id=?", String.class, id));
    assertEquals(409, admin.request("PUT", "/users/" + id, input, true).statusCode());
    long self = admin.get("/auth/me").get("id").asLong();
    assertEquals(400, admin.request("PUT", "/users/" + self, input, true).statusCode());
    assertFalse(admin.get("/users").toString().contains("password"));
    assertFalse(admin.get("/users/directory").isEmpty());
    Client manager = new Client();
    manager.login("employee001@example.test");
    assertEquals(403, manager.request("POST", "/users", input, true).statusCode());
    input.put("role", "DEMO");
    assertEquals(400, admin.request("POST", "/users", input, true).statusCode());
  }

  @Test
  void departmentsPreserveManagersAndHistoricalRecords() throws Exception {
    Client admin = new Client();
    admin.login("admin@example.test");
    var input =
        new HashMap<String, Object>(
            Map.of(
                "name",
                "Quality Engineering " + UUID.randomUUID(),
                "managerId",
                1,
                "supportTeam",
                "Service Desk"));
    long id = admin.write("/departments", "POST", input, 201).get("id").asLong();
    input.put("supportTeam", "Infrastructure");
    admin.write("/departments/" + id, "PUT", input, 200);
    assertEquals(
        "Infrastructure",
        jdbc.queryForObject("SELECT support_team FROM departments WHERE id=?", String.class, id));
    assertEquals(405, admin.request("DELETE", "/departments/" + id, null, true).statusCode());
    input.put("managerId", 999999);
    assertEquals(400, admin.request("PUT", "/departments/" + id, input, true).statusCode());
  }

  @Test
  void assetsEnforceOwnershipAssignmentAndRetirement() throws Exception {
    Client admin = new Client();
    admin.login("admin@example.test");
    String tag = "IT-" + UUID.randomUUID().toString().substring(0, 12);
    var input =
        new LinkedHashMap<String, Object>(
            Map.of(
                "assetTag",
                tag,
                "type",
                "LAPTOP",
                "manufacturer",
                "Synthetic",
                "model",
                "Test",
                "serialNumber",
                tag,
                "departmentId",
                1,
                "purchaseDate",
                "2025-01-01",
                "status",
                "AVAILABLE",
                "version",
                0));
    long id = admin.write("/assets", "POST", input, 201).get("id").asLong();
    input.put("status", "ASSIGNED");
    assertEquals(400, admin.request("PUT", "/assets/" + id, input, true).statusCode());
    input.put("assignedUserId", 14);
    var asset = admin.write("/assets/" + id, "PUT", input, 200);
    input.put("version", asset.get("version").asLong());
    Client employee = new Client();
    employee.login("employee015@example.test");
    assertEquals(404, employee.request("GET", "/assets/" + id, null, false).statusCode());
    assertEquals(403, employee.request("PUT", "/assets/" + id, input, true).statusCode());
    input.put("assignedUserId", null);
    input.put("status", "RETIRED");
    asset = admin.write("/assets/" + id, "PUT", input, 200);
    input.put("version", asset.get("version").asLong());
    input.put("status", "AVAILABLE");
    assertEquals(409, admin.request("PUT", "/assets/" + id, input, true).statusCode());
    assertEquals(200, admin.request("GET", "/assets/export", null, false).statusCode());
    assertTrue(admin.get("/assets?search=" + tag).get("total").asInt() > 0);
  }

  @Test
  void incidentStagesRequireResolutionAndSupportLinkedTickets() throws Exception {
    Client admin = new Client();
    admin.login("admin@example.test");
    var input =
        new LinkedHashMap<String, Object>(
            Map.of(
                "title",
                "Controlled incident lifecycle",
                "description",
                "Service disruption under investigation",
                "severity",
                "HIGH",
                "status",
                "INVESTIGATING",
                "ownerId",
                4,
                "affectedSystems",
                "Corporate VPN",
                "version",
                0));
    long id = admin.write("/incidents", "POST", input, 201).get("id").asLong();
    input.put("status", "RESOLVED");
    assertEquals(400, admin.request("PUT", "/incidents/" + id, input, true).statusCode());
    input.put("status", "MONITORING");
    assertEquals(409, admin.request("PUT", "/incidents/" + id, input, true).statusCode());
    for (String stage : List.of("IDENTIFIED", "MONITORING", "RESOLVED")) {
      input.put("status", stage);
      input.put("resolution", "Rolled back the gateway configuration");
      input.put("rootCause", "Configuration drift");
      input.put("review", "Add canary validation");
      var saved = admin.write("/incidents/" + id, "PUT", input, 200);
      input.put("version", saved.get("version").asLong());
    }
    var ticket = admin.write("/tickets", "POST", newTicket(), 201);
    admin.write(
        "/incidents/" + id + "/tickets",
        "POST",
        Map.of("ticketId", ticket.get("id").asLong(), "ticketVersion", 0),
        200);
    assertEquals(1, admin.get("/incidents/" + id + "/timeline").get("tickets").size());
    assertEquals(
        409,
        admin
            .request(
                "POST",
                "/incidents/" + id + "/escalate",
                Map.of("version", input.get("version")),
                true)
            .statusCode());
    assertTrue(admin.get("/incidents?search=Controlled").get("total").asInt() > 0);
    Client employee = new Client();
    employee.login("employee014@example.test");
    assertEquals(403, employee.request("GET", "/incidents", null, false).statusCode());
  }

  @Test
  void technicianDraftPermissionsAndKnowledgeTicketLinks() throws Exception {
    Client technician = new Client();
    technician.login("employee004@example.test");
    var body =
        new HashMap<String, Object>(
            Map.of(
                "title",
                "Technician draft",
                "body",
                "Troubleshooting instructions",
                "category",
                "Network",
                "tags",
                "vpn",
                "status",
                "DRAFT",
                "version",
                0));
    long id = technician.write("/knowledge-articles", "POST", body, 201).get("id").asLong();
    body.put("body", "Revised troubleshooting instructions");
    technician.write("/knowledge-articles/" + id, "PUT", body, 200);
    body.put("version", 1);
    body.put("status", "PUBLISHED");
    assertEquals(
        403, technician.request("PUT", "/knowledge-articles/" + id, body, true).statusCode());
    Client admin = new Client();
    admin.login("admin@example.test");
    admin.write("/knowledge-articles/" + id, "PUT", body, 200);
    body.put("version", 2);
    body.put("status", "DRAFT");
    assertEquals(
        403, technician.request("PUT", "/knowledge-articles/" + id, body, true).statusCode());
    var ticket = admin.write("/tickets", "POST", newTicket(), 201);
    admin.write(
        "/knowledge-articles/" + id + "/tickets",
        "POST",
        Map.of("ticketId", ticket.get("id").asLong()),
        200);
    assertEquals(
        1,
        jdbc.queryForObject(
            "SELECT count(*) FROM ticket_articles WHERE article_id=?", Integer.class, id));
    assertEquals(
        404,
        admin
            .request(
                "POST", "/knowledge-articles/" + id + "/tickets", Map.of("ticketId", 999999), true)
            .statusCode());
  }

  @Test
  void priorityChangesEscalationAndFiltersAreApplied() throws Exception {
    Client admin = new Client();
    admin.login("admin@example.test");
    var ticket = admin.write("/tickets", "POST", newTicket(), 201);
    long id = ticket.get("id").asLong();
    var input = update(ticket, "ASSIGNED");
    input.put("priority", "HIGH");
    ticket = admin.write("/tickets/" + id, "PUT", input, 200);
    assertEquals("HIGH", ticket.get("priority").asString());
    var escalated =
        admin.write(
            "/tickets/" + id + "/escalate",
            "POST",
            Map.of("version", ticket.get("version").asLong()),
            200);
    assertTrue(escalated.get("escalated").asBoolean());
    assertEquals(
        409,
        admin
            .request("POST", "/tickets/" + id + "/escalate", Map.of("version", 0), true)
            .statusCode());
    admin.write(
        "/tickets/" + id + "/escalate",
        "POST",
        Map.of("version", escalated.get("version").asLong()),
        200);
    assertTrue(
        admin
                .get("/tickets?status=ASSIGNED&priority=HIGH&sort=deadline&search=Integration")
                .get("total")
                .asInt()
            > 0);
    assertEquals(0, admin.get("/tickets?mine=true&search=unlikely-match").get("total").asInt());
    assertEquals(
        200, admin.request("GET", "/tickets/export?priority=HIGH", null, false).statusCode());
    assertFalse(admin.get("/audit-events").get("items").isEmpty());
  }

  @Test
  void slaPolicyCacheEvictsOnlyAfterCommittedChanges() throws Exception {
    Client admin = new Client();
    admin.login("admin@example.test");
    var store = context.getBean(com.masterblastermedia.resolveops.ticket.SlaPolicyStore.class);
    var priority = com.masterblastermedia.resolveops.ticket.Priority.LOW;
    store.get(priority);
    var input =
        new HashMap<String, Object>(
            Map.of(
                "responseMinutes",
                300,
                "resolutionMinutes",
                2400,
                "escalationMinutes",
                100,
                "timezone",
                "America/New_York",
                "businessStart",
                9,
                "businessEnd",
                17,
                "businessDaysOnly",
                true,
                "holidays",
                List.of("2026-12-25")));
    admin.write("/sla-policies/LOW", "PUT", input, 200);
    assertEquals(300, store.get(priority).response());
    input.put("businessEnd", 8);
    assertEquals(400, admin.request("PUT", "/sla-policies/LOW", input, true).statusCode());
    assertEquals(300, store.get(priority).response());
    input.put("businessEnd", 17);
    input.put("responseMinutes", 3000);
    assertEquals(400, admin.request("PUT", "/sla-policies/LOW", input, true).statusCode());
  }

  @Test
  void employeeCannotReprioritizeAssignOrResolve() throws Exception {
    Client employee = new Client();
    employee.login("employee014@example.test");
    var ticket = employee.write("/tickets", "POST", newTicket(), 201);
    var body = update(ticket, "OPEN");
    body.put("assigneeId", null);
    body.put("priority", "CRITICAL");
    assertEquals(
        403,
        employee.request("PUT", "/tickets/" + ticket.get("id").asLong(), body, true).statusCode());
    body.put("priority", "MEDIUM");
    body.put("status", "IN_PROGRESS");
    assertEquals(
        403,
        employee.request("PUT", "/tickets/" + ticket.get("id").asLong(), body, true).statusCode());
    body.put("status", "OPEN");
    body.put("title", "Employee updates own ticket");
    employee.write("/tickets/" + ticket.get("id").asLong(), "PUT", body, 200);
  }
}
