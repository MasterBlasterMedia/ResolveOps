$ErrorActionPreference = 'Stop'
# This drill never stops the main resolveops project or writes application records.
$compose = @('compose','-p','resolveops-review-clean','--env-file','.env.example','-f','compose.yaml','-f','infrastructure/compose.review.yaml')
function Review-Docker([string[]]$Arguments) {
    & docker @compose @Arguments
    if ($LASTEXITCODE -ne 0) { throw "Review Docker command failed: $($Arguments[0])" }
}
$before = Review-Docker @('exec','-T','postgres','psql','-U','resolveops','-d','resolveops','-Atc','SELECT count(*) FROM tickets;')
$csrf = Invoke-RestMethod http://localhost:18080/api/v1/auth/csrf -SessionVariable visitor
Invoke-RestMethod http://localhost:18080/api/v1/auth/demo -Method Post -WebSession $visitor -Headers @{$csrf.headerName=$csrf.token} | Out-Null
try {
    Review-Docker @('stop','postgres') | Out-Null
    $failed = Invoke-WebRequest http://localhost:18080/api/v1/tickets -WebSession $visitor -SkipHttpErrorCheck -TimeoutSec 45
} finally { Review-Docker @('start','--wait','postgres') | Out-Null }
if ($failed.StatusCode -ne 503) { throw "Expected sanitized 503, received $($failed.StatusCode)" }
$body = if ($failed.Content -is [byte[]]) { [Text.Encoding]::UTF8.GetString($failed.Content) } else { $failed.Content }
$body | Set-Content .runtime/recovery-outage-body.json
$problem = $body | ConvertFrom-Json
if ($problem.detail -ne 'Service temporarily unavailable. Please retry.') { throw 'Unexpected outage response' }
$recovered = Invoke-WebRequest http://localhost:18080/api/v1/tickets -WebSession $visitor -SkipHttpErrorCheck
if ($recovered.StatusCode -ne 200) { throw 'Database recovery failed' }
Review-Docker @('restart','backend','redis') | Out-Null
Review-Docker @('up','-d','--wait','--no-build') | Out-Null
$expired = Invoke-WebRequest http://localhost:18080/api/v1/tickets -WebSession $visitor -SkipHttpErrorCheck
if ($expired.StatusCode -ne 401) { throw 'Redis restart did not expire session' }
$after = Review-Docker @('exec','-T','postgres','psql','-U','resolveops','-d','resolveops','-Atc','SELECT count(*) FROM tickets;')
if ($before -ne $after) { throw 'Ticket count changed during restart' }
[pscustomobject]@{outageStatus=$failed.StatusCode;recoveryStatus=$recovered.StatusCode;expiredSessionStatus=$expired.StatusCode;persistedTickets=[int]$after;at=[DateTimeOffset]::UtcNow.ToString('o')} | ConvertTo-Json | Tee-Object .runtime/recovery-results.json
