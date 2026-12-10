param([string]$OutputPath = '.runtime/resolveops-backup.dump')
$ErrorActionPreference = 'Stop'
$destination = [IO.Path]::GetFullPath($OutputPath)
New-Item -ItemType Directory -Force (Split-Path -Parent $destination) | Out-Null
docker compose exec -T postgres pg_dump -U resolveops -d resolveops -Fc -f /tmp/resolveops-backup.dump
if ($LASTEXITCODE -ne 0) { throw 'Database backup failed' }
docker compose cp postgres:/tmp/resolveops-backup.dump $destination
if ($LASTEXITCODE -ne 0) { throw 'Backup copy failed' }
Write-Output "Backup saved to $destination"
