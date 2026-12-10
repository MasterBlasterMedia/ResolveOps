package com.masterblastermedia.resolveops.ticket;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

import com.masterblastermedia.resolveops.audit.AuditService;
import com.masterblastermedia.resolveops.notification.NotificationService;
import com.masterblastermedia.resolveops.security.CurrentUser;
import com.masterblastermedia.resolveops.shared.BusinessException;
import com.masterblastermedia.resolveops.user.*;
import java.util.Optional;
import org.junit.jupiter.api.*;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.access.AccessDeniedException;

class TicketServiceTest {
  TicketRepository repository = mock(TicketRepository.class);
  CurrentUser current = mock(CurrentUser.class);
  UserAccount actor = mock(UserAccount.class);
  UserRepository users = mock(UserRepository.class);
  AuditService audit = mock(AuditService.class);
  NotificationService notifications = mock(NotificationService.class);
  JdbcTemplate jdbc = mock(JdbcTemplate.class);
  TicketService service =
      new TicketService(
          repository, users, current, mock(SlaService.class), audit, notifications, jdbc);

  @BeforeEach
  void setup() {
    when(current.get()).thenReturn(actor);
    when(actor.getId()).thenReturn(14L);
    when(actor.getRole()).thenReturn(Role.EMPLOYEE);
  }

  @Test
  void foreignTicketIsNotDisclosed() {
    Ticket ticket = new Ticket();
    ticket.setRequesterId(15L);
    when(repository.findById(1L)).thenReturn(Optional.of(ticket));
    assertThrows(BusinessException.class, () -> service.get(1));
    verifyNoInteractions(audit, notifications);
  }

  @Test
  void ownTicketIsAccessible() {
    Ticket ticket = new Ticket();
    ticket.setRequesterId(14L);
    ticket.setDepartmentId(1L);
    org.springframework.test.util.ReflectionTestUtils.setField(ticket, "id", 1L);
    when(repository.findById(1L)).thenReturn(Optional.of(ticket));
    assertEquals(14L, service.get(1).requesterId());
    assertEquals(1L, service.get(1).id());
  }

  @Test
  void staleVersionCannotOverwrite() {
    Ticket ticket = new Ticket();
    ticket.setRequesterId(14L);
    when(repository.findById(1L)).thenReturn(Optional.of(ticket));
    assertThrows(
        BusinessException.class,
        () ->
            service.update(
                1,
                new TicketDtos.Update(
                    9,
                    "Changed title",
                    "Description",
                    "Software",
                    Priority.HIGH,
                    TicketStatus.OPEN,
                    null,
                    "")));
    verify(repository, never()).saveAndFlush(any());
  }

  @Test
  void employeeCannotAddInternalNote() {
    Ticket ticket = new Ticket();
    ticket.setRequesterId(14L);
    when(repository.findById(1L)).thenReturn(Optional.of(ticket));
    doThrow(new AccessDeniedException("staff")).when(current).requireStaff();
    assertThrows(
        AccessDeniedException.class,
        () -> service.comment(1, new TicketDtos.Comment("Private", true)));
    verifyNoInteractions(jdbc);
  }

  @Test
  void demoCannotCreate() {
    doThrow(new AccessDeniedException("read-only")).when(current).requireWriter();
    assertThrows(
        AccessDeniedException.class,
        () ->
            service.create(
                new TicketDtos.Create(
                    "Test title", "Description", "Software", Priority.LOW, null)));
    verify(repository, never()).saveAndFlush(any());
  }

  @Test
  void pageSizeIsBounded() {
    assertThrows(
        BusinessException.class, () -> service.list("", null, null, false, 0, 1000, "created"));
    verifyNoInteractions(repository);
  }
}
