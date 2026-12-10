#!/bin/sh
set -eu
if [ -z "${DATABASE_PASSWORD:-}" ]; then
  DATABASE_PASSWORD="$(cat /run/resolveops/database-password)"
  export DATABASE_PASSWORD
fi
exec java -XX:MaxRAMPercentage=70 -jar /app/app.jar
