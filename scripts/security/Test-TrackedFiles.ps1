# Forbidden files (scripts/security/forbidden-files.txt) and personal data (Test-Privacy.ps1) in the files git
# tracks, or in a given list. File names come from "git ls-files -z" with core.quotePath=false, so names with
# non-ASCII characters are checked as they are (not quoted and silently skipped). Used by the security gate and by
# the CI job "privacy" (also under PowerShell 7 on Linux, where only the built-in rules apply).
#   default   returns finding objects (kind, file, detail) for the caller
#   -Report   prints the findings masked and exits with code 1 if there are any
param([string[]]$Paths, [string]$Root = (Split-Path (Split-Path $PSScriptRoot -Parent) -Parent), [string]$Base = '', [switch]$Report)
$ErrorActionPreference = 'Stop'
[Console]::OutputEncoding = New-Object Text.UTF8Encoding($false)
function GitList([string[]]$arguments) { @(((& git -c core.quotePath=false @arguments -z) -join "`n") -split "`0" | Where-Object { $_ }) }
Push-Location $Root
try {
    if (-not $Paths) {
        $deleted = @(GitList @('ls-files', '-d'))
        $Paths = @(GitList @('ls-files') | Where-Object { $deleted -notcontains $_ })
    }
    $forbidden = @(Get-Content (Join-Path $PSScriptRoot 'forbidden-files.txt') -Encoding utf8 | Where-Object { $_ -and -not $_.StartsWith('#') })
    $findings = New-Object System.Collections.Generic.List[object]
    foreach ($p in $Paths) {
        $rel = $p.Replace('\', '/'); if ($Base -and $rel.StartsWith($Base.Replace('\', '/').TrimEnd('/') + '/', [StringComparison]::OrdinalIgnoreCase)) { $rel = $rel.Substring($Base.TrimEnd('\', '/').Length + 1) }
        if ($rel -notmatch '\.example\.' -and ($forbidden | Where-Object { $rel -match "(?i)$_" })) { $findings.Add([pscustomobject]@{ kind = 'forbidden'; file = $rel; detail = 'verbotener Dateiname' }) }
    }
    foreach ($h in @(& (Join-Path $PSScriptRoot 'Test-Privacy.ps1') -Paths $Paths -Root $Root -Base $Base)) { $findings.Add([pscustomobject]@{ kind = 'privacy'; file = $h.file; detail = "$($h.line) $($h.rule) $($h.masked)" }) }
} finally { Pop-Location }
if (-not $Report) { return $findings }
foreach ($f in $findings) { Write-Host "FAIL  $($f.kind): $($f.file) $($f.detail)" -ForegroundColor Red }
if ($findings.Count) { Write-Host "$($findings.Count) Fund(e) in $($Paths.Count) Dateien." -ForegroundColor Red; exit 1 }
Write-Host "PASS  $($Paths.Count) Dateien: keine verbotenen Dateien, keine persönlichen Daten" -ForegroundColor Green
exit 0
