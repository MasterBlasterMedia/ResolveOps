param([string]$BackupPath = '.runtime/resolveops-backup.dump')
$ErrorActionPreference = 'Stop'
if (!(Test-Path -LiteralPath $BackupPath)) { throw 'Backup file does not exist' }
# Restore into a separate disposable database. The live database is never overwritten.
$restoreDatabase = 'resolveops_restore_' + [DateTimeOffset]::UtcNow.ToUnixTimeSeconds()
docker compose cp ([IO.Path]::GetFullPath($BackupPath)) postgres:/tmp/resolveops-restore.dump
if ($LASTEXITCODE -ne 0) { throw 'Backup transfer failed' }
docker compose exec -T postgres createdb -U resolveops $restoreDatabase
if ($LASTEXITCODE -ne 0) { throw 'Verification database creation failed' }
try {
    docker compose exec -T postgres pg_restore -U resolveops -d $restoreDatabase --no-owner --exit-on-error /tmp/resolveops-restore.dump
    if ($LASTEXITCODE -ne 0) { throw 'Restore failed' }
    docker compose exec -T postgres psql -U resolveops -d $restoreDatabase -c 'SELECT (SELECT count(*) FROM tickets) AS tickets, (SELECT count(*) FROM assets) AS assets, (SELECT count(*) FROM users) AS users, (SELECT count(*) FROM flyway_schema_history WHERE success) AS migrations;'
    if ($LASTEXITCODE -ne 0) { throw 'Restore verification query failed' }
    Write-Output 'Restore completed and relational data was queried successfully.'
} finally {
    docker compose exec -T postgres dropdb -U resolveops $restoreDatabase
}
