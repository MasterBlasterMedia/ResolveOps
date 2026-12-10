$ErrorActionPreference = 'Stop'
Push-Location "$PSScriptRoot/../backend"
try { ./mvnw.cmd clean verify; if ($LASTEXITCODE -ne 0) { throw 'Backend tests failed' } } finally { Pop-Location }
Push-Location "$PSScriptRoot/../frontend"
try {
    npm ci
    if ($LASTEXITCODE -ne 0) { throw 'Dependency installation failed' }
    foreach ($task in @('typecheck','lint','test','build','e2e')) {
        npm run $task
        if ($LASTEXITCODE -ne 0) { throw "Frontend $task failed" }
    }
} finally { Pop-Location }
