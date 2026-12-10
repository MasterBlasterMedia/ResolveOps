#!/bin/sh
set -eu
backup=${1:-.runtime/resolveops-backup.dump}
test -f "$backup"
restore_database="resolveops_restore_$(date +%s)"
docker compose exec -T postgres createdb -U resolveops "$restore_database"
trap 'docker compose exec -T postgres dropdb -U resolveops "$restore_database"' EXIT
docker compose exec -T postgres pg_restore -U resolveops -d "$restore_database" --no-owner --exit-on-error < "$backup"
docker compose exec -T postgres psql -U resolveops -d "$restore_database" -c 'SELECT count(*) AS restored_tickets FROM tickets;'
