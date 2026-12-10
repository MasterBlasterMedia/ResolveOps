$ErrorActionPreference = 'Stop'
docker compose ps
$response = Invoke-WebRequest 'http://localhost:8080/healthz'
if ($response.StatusCode -ne 200) { throw 'Frontend is not healthy' }
docker compose exec -T backend wget -q -O - http://localhost:8081/actuator/health
if ($LASTEXITCODE -ne 0) { throw 'Backend is not healthy' }
