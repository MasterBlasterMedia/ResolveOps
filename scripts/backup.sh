#!/bin/sh
set -eu
mkdir -p .runtime
docker compose exec -T postgres pg_dump -U resolveops -d resolveops -Fc > .runtime/resolveops-backup.dump
echo 'Backup saved to .runtime/resolveops-backup.dump'
