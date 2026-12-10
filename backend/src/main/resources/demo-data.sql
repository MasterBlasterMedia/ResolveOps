INSERT INTO departments(id,name,support_team) SELECT n,(ARRAY['IT Operations','Engineering','Finance','People & Culture','Sales','Marketing','Customer Success','Legal','Facilities','Executive Office'])[n],CASE WHEN n IN (1,2) THEN 'Infrastructure' ELSE 'Service Desk' END FROM generate_series(1,10) n;
INSERT INTO users(id,email,display_name,password_hash,role,department_id)
 SELECT n,'employee'||lpad(n::text,3,'0')||'@example.test',
 (ARRAY['Alex','Jordan','Taylor','Morgan','Sam','Casey','Avery','Riley','Jamie','Cameron'])[((n-1)%10)+1]||' '||
 (ARRAY['Rivera','Chen','Bennett','Patel','Brooks','Reed','Kim','Hayes','Singh','Ellis'])[((n-1)/10)+1],
 '!unusable',CASE WHEN n<=3 THEN 'MANAGER' WHEN n<=13 THEN 'TECHNICIAN' ELSE 'EMPLOYEE' END,((n-1)%10)+1 FROM generate_series(1,100) n;
INSERT INTO users(id,email,display_name,password_hash,role,department_id) VALUES (101,'demo@resolveops.test','Demo Visitor','!unusable','DEMO',1);
UPDATE departments SET manager_id=((id-1)%3)+1;
INSERT INTO assets(id,asset_tag,type,manufacturer,model,serial_number,assigned_user_id,department_id,purchase_date,warranty_expiration,status)
 SELECT n,'RO-'||lpad(n::text,5,'0'),(ARRAY['LAPTOP','DESKTOP','SERVER','NETWORK','MOBILE','LICENSE','PERIPHERAL'])[((n-1)%7)+1],
 (ARRAY['Lenovo','Dell','Cisco','Apple'])[((n-1)%4)+1],(ARRAY['ThinkPad T14','Latitude 7450','Catalyst 9200','MacBook Pro'])[((n-1)%4)+1],
 'SYNTHETIC-SN-'||n,CASE WHEN n%5<3 THEN ((n-1)%100)+1 ELSE null END,((n-1)%10)+1,
 current_date-((n*7)%1200),current_date-((n*7)%1200)+1095,CASE WHEN n%5<3 THEN 'ASSIGNED' WHEN n%5=3 THEN 'AVAILABLE' ELSE 'MAINTENANCE' END FROM generate_series(1,200) n;
INSERT INTO incidents(id,title,description,severity,status,owner_id,affected_systems,resolution,root_cause,review,created_at,updated_at,resolved_at)
 SELECT n,(ARRAY['VPN gateway instability','Email delivery delays','Identity provider latency','Core network packet loss','Customer portal degradation'])[((n-1)%5)+1]||' · region '||(((n-1)%4)+1),
 'Synthetic incident: service monitoring detected elevated errors. The operations team is investigating affected components.',
 (ARRAY['CRITICAL','HIGH','MEDIUM','LOW'])[((n-1)%4)+1],CASE WHEN n%4=0 THEN 'INVESTIGATING' ELSE 'RESOLVED' END,
 ((n-1)%10)+4,'Corporate network, identity services',CASE WHEN n%4<>0 THEN 'Rolled back the configuration and validated service health.' ELSE '' END,
 CASE WHEN n%4<>0 THEN 'Configuration drift during a maintenance window.' ELSE '' END,CASE WHEN n%4<>0 THEN 'Add canary checks and configuration validation.' ELSE '' END,
 now()-n*interval '1 day',now()-n*interval '1 day'+interval '2 hours',CASE WHEN n%4<>0 THEN now()-n*interval '1 day'+interval '2 hours' ELSE null END FROM generate_series(1,50) n;
INSERT INTO tickets(id,title,description,category,priority,status,requester_id,assignee_id,department_id,asset_id,incident_id,response_due_at,resolution_due_at,responded_at,resolved_at,resolution,created_at,updated_at)
 SELECT n,(ARRAY['Unable to connect to the corporate VPN','Laptop battery needs replacement','Access request for analytics workspace','Video conferencing audio drops','Shared drive permissions review','Email search is not returning results','New starter workstation setup','Printer queue stuck on pending','Multi-factor authentication reset','Software license renewal request','External monitor flickers','Slow performance after update','Wireless connection intermittent','Password manager onboarding','Development environment access','Security update installation failed','Mobile device enrollment','Dashboard data refresh delayed','Conference room display offline','Request for approved design software'])[((n-1)%20)+1],
 'Synthetic support request from the '||(SELECT name FROM departments WHERE id=((n-1)%10)+1)||' team. Please investigate the reported issue and document the resolution.',
 (ARRAY['Network','Hardware','Access','Software','Email'])[((n-1)%5)+1],(ARRAY['LOW','MEDIUM','MEDIUM','HIGH','CRITICAL'])[((n-1)%5)+1],
 (ARRAY['OPEN','ASSIGNED','IN_PROGRESS','PENDING','RESOLVED','CLOSED','IN_PROGRESS'])[((n-1)%7)+1],((n-1)%87)+14,
 CASE WHEN n%7<>1 THEN ((n-1)%10)+4 ELSE null END,((n-1)%10)+1,CASE WHEN n%3=0 THEN ((n-1)%200)+1 ELSE null END,CASE WHEN n%9=0 THEN ((n-1)%50)+1 ELSE null END,
 now()-((n-1)%60)*interval '1 day'+interval '4 hours',now()-((n-1)%60)*interval '1 day'+interval '2 days',
 CASE WHEN n%7<>1 THEN now()-((n-1)%60)*interval '1 day'+interval '1 hour' ELSE null END,
 CASE WHEN (n-1)%7 IN (4,5) THEN now()-((n-1)%60)*interval '1 day'+((n%50)+1)*interval '1 hour' ELSE null END,
 CASE WHEN (n-1)%7 IN (4,5) THEN 'Validated configuration, applied the fix, and confirmed recovery with the requester.' ELSE '' END,
 now()-((n-1)%60)*interval '1 day'-interval '3 days',now()-((n-1)%60)*interval '1 day' FROM generate_series(1,500) n;
-- Ensure history is entirely in the past while preserving meaningful SLA outcomes.
UPDATE tickets SET resolved_at=CASE WHEN resolved_at IS NULL THEN NULL ELSE least(resolved_at,now()-interval '10 minutes') END,responded_at=CASE WHEN responded_at IS NULL THEN NULL ELSE least(responded_at,now()-interval '1 hour') END;
INSERT INTO ticket_comments(ticket_id,author_id,body,internal,created_at) SELECT id,coalesce(assignee_id,4),'Initial triage completed. Configuration and service health are being checked.',false,created_at+interval '30 minutes' FROM tickets WHERE id%3=0;
INSERT INTO audit_events(actor_id,resource_type,resource_id,action,detail,created_at) SELECT requester_id,'ticket',id,'CREATED',title,created_at FROM tickets;
INSERT INTO audit_events(actor_id,resource_type,resource_id,action,detail,created_at) SELECT assignee_id,'ticket',id,'RESOLVED',resolution,resolved_at FROM tickets WHERE resolved_at IS NOT NULL;
INSERT INTO knowledge_articles(id,title,body,category,tags,status,author_id,created_at,updated_at)
 SELECT n,(ARRAY['Connect securely to the corporate VPN','Set up multi-factor authentication','Troubleshoot conference room audio','Request access to a shared workspace','Keep your workstation up to date','Recover a locked account','Prepare a laptop for a new starter','Report a suspicious email','Resolve common printing issues','Use the software request process'])[((n-1)%10)+1]||CASE WHEN n>10 THEN ' · guide '||((n-1)/10+1) ELSE '' END,
 'Before you begin\nConfirm that you have an active employee account and an internet connection.\n\n1. Open the approved application from your managed device.\n2. Sign in with your company account and complete verification.\n3. Check the service status and retry the operation.\n\nIf the issue continues\nCreate a support ticket with the error message, time of occurrence, and steps already tried. Never include passwords or verification codes.\n\nVerification\nConfirm that the expected service is available before closing the request.',
 (ARRAY['Getting started','Security','Troubleshooting'])[((n-1)%3)+1],'onboarding,service-desk',CASE WHEN n%6=0 THEN 'DRAFT' ELSE 'PUBLISHED' END,((n-1)%3)+1,now()-n*interval '1 day',now()-n*interval '12 hours' FROM generate_series(1,30) n;
INSERT INTO article_versions(article_id,version,title,body,author_id) SELECT id,version,title,body,author_id FROM knowledge_articles;
INSERT INTO notifications(recipient_id,title,message,link,deduplication_key) VALUES (101,'Welcome to ResolveOps','Explore synthetic service operations data. This demo is read-only.','/about','demo-welcome');
SELECT setval(pg_get_serial_sequence('departments','id'),(SELECT max(id) FROM departments));
SELECT setval(pg_get_serial_sequence('users','id'),(SELECT max(id) FROM users));
SELECT setval(pg_get_serial_sequence('assets','id'),(SELECT max(id) FROM assets));
SELECT setval(pg_get_serial_sequence('incidents','id'),(SELECT max(id) FROM incidents));
SELECT setval(pg_get_serial_sequence('tickets','id'),(SELECT max(id) FROM tickets));
SELECT setval(pg_get_serial_sequence('knowledge_articles','id'),(SELECT max(id) FROM knowledge_articles));
