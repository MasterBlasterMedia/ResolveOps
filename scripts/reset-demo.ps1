param([switch]$ConfirmReset)
$ErrorActionPreference = 'Stop'
if (!$ConfirmReset) { throw 'This deletes this Compose project’s data and local database secret. Back up first, then rerun with -ConfirmReset.' }
docker compose down --volumes
if ($LASTEXITCODE -ne 0) { throw 'Reset failed' }
docker compose up --build -d --wait
if ($LASTEXITCODE -ne 0) { throw 'Startup failed' }
