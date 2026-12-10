# Checks whether Authenticode code signing is ready, without signing anything (docs/security/CODE_SIGNING.md):
# signtool from the Windows SDK, the certificate named by EMBERDECK_SIGN_THUMBPRINT in the certificate store (for Certum:
# SimplySign Desktop signed in, so the cloud certificate appears there), its private key, the "Code Signing" usage, the
# validity dates and the timestamp address. No password, PIN or token is read, asked for or printed.
# Usage:  powershell -File scripts/release/Test-CodeSigning.ps1            # report
#         powershell -File scripts/release/Test-CodeSigning.ps1 -TrySign   # also signs and verifies a temporary copy of a
#                                                                          # built EmberDeck.exe (needs SimplySign signed in)
#         -Quiet (only problems), -SignToolPath (prints the signtool path; used by scripts/Build.ps1)
param([switch]$Quiet, [switch]$SignToolPath, [switch]$TrySign)
$ErrorActionPreference = 'Stop'
$root = Split-Path (Split-Path $PSScriptRoot -Parent) -Parent

function Find-SignTool {
    $kits = Get-ChildItem "${env:ProgramFiles(x86)}\Windows Kits\10\bin\*\x64\signtool.exe" -ErrorAction SilentlyContinue | Sort-Object FullName -Descending
    if ($kits) { return $kits[0].FullName }
    $onPath = Get-Command signtool.exe -ErrorAction SilentlyContinue
    if ($onPath) { return $onPath.Source }
    return $null
}
$tool = Find-SignTool
if ($SignToolPath) { if (-not $tool) { exit 1 }; Write-Output $tool; exit 0 }

$problems = New-Object System.Collections.Generic.List[string]
function Ok([string]$text) { if (-not $Quiet) { Write-Host "PASS  $text" -ForegroundColor Green } }
function Note([string]$text) { if (-not $Quiet) { Write-Host "INFO  $text" -ForegroundColor DarkGray } }

if ($tool) { Ok "signtool: $tool" } else { $problems.Add('signtool.exe fehlt (Windows SDK, Komponente "Windows SDK Signing Tools for Desktop Apps").') }

$thumbprint = ($env:EMBERDECK_SIGN_THUMBPRINT -replace '[^0-9A-Fa-f]', '').ToUpperInvariant()
$certificate = $null
if (-not $thumbprint) { $problems.Add('EMBERDECK_SIGN_THUMBPRINT ist nicht gesetzt (Fingerabdruck des Code-Signing-Zertifikats, als Benutzervariable).') }
else {
    $certificate = @(Get-ChildItem Cert:\CurrentUser\My, Cert:\LocalMachine\My -ErrorAction SilentlyContinue | Where-Object Thumbprint -eq $thumbprint) | Select-Object -First 1
    $short = $thumbprint.Substring(0, [Math]::Min(8, $thumbprint.Length)) + '…'
    if (-not $certificate) { $problems.Add("Zertifikat $short nicht im Zertifikatspeicher. Für Certum: SimplySign Desktop starten und anmelden, dann erneut prüfen.") }
    else {
        Ok "Zertifikat gefunden: $($certificate.GetNameInfo('SimpleName', $false)) ($short)"
        if (-not $certificate.HasPrivateKey) { $problems.Add('Zum Zertifikat gehört kein privater Schlüssel auf diesem PC (SimplySign nicht angemeldet?).') } else { Ok 'Privater Schlüssel erreichbar' }
        $codeSigning = $certificate.EnhancedKeyUsageList | Where-Object ObjectId -eq '1.3.6.1.5.5.7.3.3'
        if (-not $codeSigning) { $problems.Add('Das Zertifikat ist nicht für Codesignatur ausgestellt (EKU 1.3.6.1.5.5.7.3.3 fehlt).') } else { Ok 'Verwendungszweck: Codesignatur' }
        $now = Get-Date
        if ($certificate.NotBefore -gt $now -or $certificate.NotAfter -lt $now) { $problems.Add("Zertifikat nicht gültig (gültig vom $($certificate.NotBefore.ToString('d')) bis $($certificate.NotAfter.ToString('d'))).") }
        elseif ($certificate.NotAfter -lt $now.AddDays(30)) { Note "Zertifikat läuft am $($certificate.NotAfter.ToString('d')) ab: rechtzeitig verlängern (bereits signierte Dateien bleiben dank Zeitstempel gültig)." }
        else { Ok "Gültig bis $($certificate.NotAfter.ToString('d'))" }
        if ($certificate.Issuer -notmatch 'Certum') { Note "Aussteller ist nicht Certum ($($certificate.GetNameInfo('SimpleName', $true))). Das funktioniert genauso, wenn die Zertifizierungsstelle Windows-vertrauenswürdig ist." }
    }
}

$timestamp = if ($env:EMBERDECK_SIGN_TIMESTAMP) { $env:EMBERDECK_SIGN_TIMESTAMP } else { 'http://time.certum.pl' }
if ($timestamp -notmatch '^https?://[A-Za-z0-9.-]+(:\d+)?(/\S*)?$') { $problems.Add("EMBERDECK_SIGN_TIMESTAMP ist keine gültige Adresse: $timestamp") } else { Ok "Zeitstempel (RFC 3161): $timestamp" }

if ($TrySign -and -not $problems.Count) {
    $source = Join-Path $root 'artifacts/publish/EmberDeck.exe'
    if (-not (Test-Path -LiteralPath $source)) { $problems.Add('Für -TrySign zuerst bauen (scripts/Build.ps1); es fehlt artifacts/publish/EmberDeck.exe.') }
    else {
        $copy = Join-Path ([IO.Path]::GetTempPath()) ('emberdeck-signtest-' + [guid]::NewGuid().ToString('N').Substring(0, 8) + '.exe')
        Copy-Item -LiteralPath $source -Destination $copy
        try {
            & $tool sign /sha1 $thumbprint /fd sha256 /tr $timestamp /td sha256 /d 'EmberDeck' $copy | Out-Null
            if ($LASTEXITCODE) { $problems.Add('Probesignatur fehlgeschlagen (signtool-Ausgabe oben).') }
            else {
                & $tool verify /pa /tw $copy | Out-Null
                $signature = Get-AuthenticodeSignature -LiteralPath $copy
                if ($LASTEXITCODE -or $signature.Status -ne 'Valid' -or -not $signature.TimeStamperCertificate) { $problems.Add("Probesignatur nicht gültig ($($signature.Status)).") } else { Ok 'Probesignatur gültig, mit Zeitstempel' }
            }
        } finally { Remove-Item -LiteralPath $copy -Force -ErrorAction SilentlyContinue }
    }
}

if ($problems.Count) { $problems | ForEach-Object { Write-Host "FAIL  $_" -ForegroundColor Red }; exit 1 }
if (-not $Quiet) { Write-Host 'Code-Signierung bereit.' -ForegroundColor Green }
exit 0
