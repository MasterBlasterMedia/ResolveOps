-- Preserve null as an actual unresolved state (PostgreSQL LEAST ignores null operands).
UPDATE tickets SET resolved_at=NULL WHERE status NOT IN ('RESOLVED','CLOSED');
UPDATE tickets SET responded_at=NULL WHERE status='OPEN' AND NOT EXISTS
 (SELECT 1 FROM ticket_comments c JOIN users u ON u.id=c.author_id WHERE c.ticket_id=tickets.id AND NOT c.internal AND u.role IN ('ADMIN','MANAGER','TECHNICIAN'));
ALTER TABLE tickets ADD CONSTRAINT ck_ticket_resolution_state CHECK
 ((status IN ('RESOLVED','CLOSED')) = (resolved_at IS NOT NULL));
