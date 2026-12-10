$ErrorActionPreference = 'Stop'
# Run after Maven verify and npm ci. Read installed metadata; never infer licenses from names.
Add-Type -AssemblyName System.IO.Compression.FileSystem
$repository = Join-Path $env:USERPROFILE '.m2/repository'
$jar = Get-ChildItem backend/target -Filter 'resolveops-*.jar' | Select-Object -First 1
$archive = [IO.Compression.ZipFile]::OpenRead($jar.FullName)
try { $libraries = @($archive.Entries | Where-Object FullName -Like 'BOOT-INF/lib/*.jar' | ForEach-Object Name) }
finally { $archive.Dispose() }
$poms = Get-ChildItem $repository -Recurse -Filter '*.pom'
$index = @{}
foreach ($pom in $poms) { $index[$pom.BaseName + '.jar'] = $pom.FullName }
function Read-License([string]$path) {
    [xml]$pom = Get-Content -LiteralPath $path -Raw
    $licenses = @($pom.project.licenses.license | Where-Object { $_.name })
    if ($licenses.Count -gt 0) { return ($licenses | ForEach-Object { $_.name + ' <' + $_.url + '>' }) -join ' OR ' }
    $parent = $pom.project.parent
    if ($parent) {
        $relative = ($parent.groupId -replace '\.', '/') + '/' + $parent.artifactId + '/' + $parent.version + '/' + $parent.artifactId + '-' + $parent.version + '.pom'
        $parentPath = Join-Path $repository $relative
        if (Test-Path -LiteralPath $parentPath) { return Read-License $parentPath }
    }
    return 'UNRESOLVED'
}
$rows = foreach ($library in $libraries) {
    $path = $index[$library]
    $license = if ($path) { Read-License $path } else { 'UNRESOLVED' }
    $metadata = if ($path) { 'https://repo.maven.apache.org/maven2/' + $path.Substring($repository.Length + 1).Replace('\','/') } else { '' }
    if (!$path) {
        $outer = [IO.Compression.ZipFile]::OpenRead($jar.FullName)
        $memory = [IO.MemoryStream]::new()
        try {
            $stream = $outer.GetEntry('BOOT-INF/lib/' + $library).Open()
            try { $stream.CopyTo($memory) } finally { $stream.Dispose() }
            $memory.Position = 0
            $inner = [IO.Compression.ZipArchive]::new($memory, [IO.Compression.ZipArchiveMode]::Read)
            try {
                $entry = $inner.Entries | Where-Object FullName -Match '(^|/)LICENSE(\.txt)?$' | Select-Object -First 1
                if ($entry) {
                    $reader = [IO.StreamReader]::new($entry.Open())
                    try { $notice = $reader.ReadToEnd() } finally { $reader.Dispose() }
                    if ($notice -match 'Apache License' -and $notice -match 'Version 2.0, January 2004') {
                        $license = 'Apache-2.0 (verified embedded license)'
                        $metadata = 'BOOT-INF/lib/' + $library + '!/' + $entry.FullName
                    }
                }
            } finally { $inner.Dispose() }
        } finally { $outer.Dispose(); $memory.Dispose() }
    }
    [pscustomobject]@{ Artifact = $library; License = $license; Metadata = $metadata }
}
$rows | Sort-Object Artifact | Export-Csv docs/deployment/BACKEND_LICENSES.csv -NoTypeInformation
$rows | Group-Object License | Select-Object Count, Name
if ($rows.License -contains 'UNRESOLVED') { throw 'Resolve missing license metadata before distributing binaries' }
