param([switch]$SkipBuild)
$ErrorActionPreference = 'Stop'
$projectRoot = Split-Path $PSScriptRoot -Parent
Push-Location -LiteralPath $projectRoot
$hostProcess = $null
$onboardingProcess = $null
$onboardingData = Join-Path $env:TEMP ("EmberDeck-e2e-" + [guid]::NewGuid().ToString("N").Substring(0, 8))
try {
    $running = Get-Process -Name EmberDeck -ErrorAction SilentlyContinue | Where-Object { $_.Path -notlike "*\Programs\EmberDeck Test\*" }
    if ($running) { throw 'Close existing EmberDeck instances before running UI tests.' }
    if (!$SkipBuild) {
        npm run build --prefix src/ui
        if ($LASTEXITCODE) { throw 'UI build failed' }
        dotnet build src/EmberDeck/EmberDeck.csproj --nologo -v:q
        if ($LASTEXITCODE) { throw 'Windows build failed' }
    }
    $hostPath = Join-Path $projectRoot 'src/EmberDeck/bin/Debug/net10.0-windows10.0.19041.0/EmberDeck.exe'
    $hostProcess = Start-Process -FilePath $hostPath -ArgumentList '--inspect-ui=9223' -WindowStyle Hidden -PassThru
    $ready = $false
    for ($attempt=0; $attempt -lt 40; $attempt++) {
        try { $null = Invoke-WebRequest -Uri 'http://127.0.0.1:9223/json/version' -TimeoutSec 1 -UseBasicParsing; $ready=$true; break }
        catch { Start-Sleep -Milliseconds 250 }
    }
    if (!$ready) { throw 'EmberDeck diagnostic WebView did not become ready.' }
    # Second host with an empty data folder for the first-run tests (never the real profile).
    $onboardingProcess = Start-Process -FilePath $hostPath -ArgumentList "--inspect-ui=9224", "--data-dir=$onboardingData" -WindowStyle Hidden -PassThru
    for ($attempt=0; $attempt -lt 40; $attempt++) {
        try { $null = Invoke-WebRequest -Uri 'http://127.0.0.1:9224/json/version' -TimeoutSec 1 -UseBasicParsing; break }
        catch { Start-Sleep -Milliseconds 250 }
    }
    npm run test:e2e --prefix src/ui
    if ($LASTEXITCODE) { throw 'UI tests failed' }
} finally {
    if ($onboardingProcess -and !$onboardingProcess.HasExited) {
        $null = $onboardingProcess.CloseMainWindow()
        if (!$onboardingProcess.WaitForExit(5000)) { Stop-Process -Id $onboardingProcess.Id }
    }
    Remove-Item -Recurse -Force $onboardingData -ErrorAction SilentlyContinue
    if ($hostProcess -and !$hostProcess.HasExited) {
        $null = $hostProcess.CloseMainWindow()
        if (!$hostProcess.WaitForExit(5000)) { Stop-Process -Id $hostProcess.Id }
    }
    Pop-Location
}
