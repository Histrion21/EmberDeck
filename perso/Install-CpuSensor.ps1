#Requires -RunAsAdministrator
<#
.SYNOPSIS
  Installe (ou retire) ce qu'il faut pour la température CPU dans EmberDeck perso :
  le pilote PawnIO et le service Windows « EmberDeckCpuSensor ».

.DESCRIPTION
  Mêmes étapes que l'installateur officiel « Pour tous les utilisateurs » (installer/EmberDeck.iss) :
   1. PawnIO 2.2.0 : téléchargé depuis sa release GitHub officielle, vérifié (taille, SHA-256 épinglé,
      signature Authenticode valide), puis installé en silencieux. Ignoré s'il est déjà installé.
   2. Le service : le build Release de src\EmberDeck.CpuSensor est copié dans
      C:\Program Files\EmberDeck-perso\Sensor (dossier protégé : le service tourne en LocalSystem, son
      programme ne doit pas rester dans un dossier modifiable sans droits admin), puis déclaré, démarré
      et relancé automatiquement en cas d'échec.
  Le service ne fait que lire la température du processeur (et les FPS pour la vue Gaming) et la publie
  dans une clé de registre en lecture seule pour EmberDeck.

  À lancer dans un PowerShell ouvert « en tant qu'administrateur ».
  Avant : compiler le service en Release (dotnet build src\EmberDeck.CpuSensor -c Release).

.PARAMETER Uninstall
  Arrête et supprime le service et son dossier. PawnIO reste installé (d'autres outils matériels
  l'utilisent ; il se désinstalle depuis Paramètres Windows → Applications).

.EXAMPLE
  .\perso\Install-CpuSensor.ps1
.EXAMPLE
  .\perso\Install-CpuSensor.ps1 -Uninstall
#>
param(
    [switch]$Uninstall,
    [string]$Source = (Join-Path $PSScriptRoot '..\src\EmberDeck.CpuSensor\bin\Release\net10.0-windows10.0.19041.0')
)
$ErrorActionPreference = 'Stop'

$ServiceName = 'EmberDeckCpuSensor'
$Target      = Join-Path $env:ProgramFiles 'EmberDeck-perso\Sensor'
$Image       = Join-Path $Target 'EmberDeck.CpuSensor.exe'
$ServiceKey  = "HKLM:\SYSTEM\CurrentControlSet\Services\$ServiceName"
$sc          = Join-Path $env:SystemRoot 'System32\sc.exe'

# PawnIO : exactement la version épinglée par EmberDeck (src\EmberDeck.Setup\Engine.cs, PawnIoDriver).
$PawnIoUrl    = 'https://github.com/namazso/PawnIO.Setup/releases/download/2.2.0/PawnIO_setup.exe'
$PawnIoSha256 = '1f519a22e47187f70a1379a48ca604981c4fcf694f4e65b734aaa74a9fba3032'
$PawnIoSize   = 3410960

function Step($text) { Write-Host "`n== $text" -ForegroundColor Cyan }
function Invoke-Sc([string[]]$arguments, [int[]]$ok = @(0)) {
    & $sc @arguments | Out-Null
    if ($ok -notcontains $LASTEXITCODE) { throw "sc.exe $($arguments -join ' ') : erreur $LASTEXITCODE" }
}
function Get-ServiceImage {
    if (-not (Test-Path $ServiceKey)) { return $null }
    return ((Get-ItemProperty $ServiceKey).ImagePath -replace '"', '').Trim()
}
function Stop-SensorService {
    $service = Get-Service $ServiceName -ErrorAction SilentlyContinue
    if ($service -and $service.Status -ne 'Stopped') {
        Stop-Service $ServiceName -Force
        $service.WaitForStatus('Stopped', [TimeSpan]::FromSeconds(20))
    }
}

$existing = Get-ServiceImage
if ($existing -and -not [string]::Equals($existing, $Image, [StringComparison]::OrdinalIgnoreCase)) {
    throw "Un service $ServiceName existe déjà pour un autre programme ($existing), par exemple une installation officielle d'EmberDeck. Rien n'a été modifié."
}

if ($Uninstall) {
    Step 'Retrait du service'
    if ($existing) {
        Stop-SensorService
        Invoke-Sc @('delete', $ServiceName)
        Write-Host 'Service supprimé.'
    } else { Write-Host 'Service absent, rien à supprimer.' }
    if (Test-Path $Target) { Remove-Item (Split-Path $Target) -Recurse -Force; Write-Host "Dossier supprimé : $(Split-Path $Target)" }
    Write-Host "`nTerminé. PawnIO reste installé (Paramètres Windows → Applications pour le retirer)." -ForegroundColor Green
    return
}

Step 'Vérifications'
if (-not (Test-Path (Join-Path $Source 'EmberDeck.CpuSensor.exe'))) {
    throw "Build du service introuvable dans $Source. Compile d'abord : dotnet build src\EmberDeck.CpuSensor -c Release"
}
$cpu = Get-ItemProperty 'HKLM:\HARDWARE\DESCRIPTION\System\CentralProcessor\0'
Write-Host "Processeur : $($cpu.ProcessorNameString.Trim())"
Write-Host "Source du service : $(Resolve-Path $Source)"

Step 'Pilote PawnIO'
$pawnIoInstalled = (Test-Path 'HKLM:\SOFTWARE\Microsoft\Windows\CurrentVersion\Uninstall\PawnIO') -or
                   (Test-Path 'HKLM:\SOFTWARE\WOW6432Node\Microsoft\Windows\CurrentVersion\Uninstall\PawnIO')
if ($pawnIoInstalled) {
    Write-Host 'Déjà installé.'
} else {
    $setup = Join-Path ([IO.Path]::GetTempPath()) ("PawnIO_setup_" + [guid]::NewGuid().ToString('N') + '.exe')
    try {
        Write-Host "Téléchargement : $PawnIoUrl"
        [Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12
        Invoke-WebRequest -Uri $PawnIoUrl -OutFile $setup -UseBasicParsing
        $size = (Get-Item $setup).Length
        if ($size -ne $PawnIoSize) { throw "Taille inattendue ($size octets au lieu de $PawnIoSize). Installation annulée." }
        $hash = (Get-FileHash $setup -Algorithm SHA256).Hash
        if ($hash -ne $PawnIoSha256) { throw "Empreinte SHA-256 inattendue ($hash). Installation annulée." }
        $signature = Get-AuthenticodeSignature $setup
        if ($signature.Status -ne 'Valid') { throw "Signature numérique non valide ($($signature.Status)). Installation annulée." }
        Write-Host "Vérifié : taille, SHA-256 et signature ($($signature.SignerCertificate.Subject))."
        $process = Start-Process $setup -ArgumentList '-install', '-silent' -Wait -PassThru
        if ($process.ExitCode -notin 0, 3010) { throw "L'installation de PawnIO a échoué (code $($process.ExitCode))." }
        Write-Host ('PawnIO installé.' + $(if ($process.ExitCode -eq 3010) { ' Un redémarrage de Windows sera peut-être nécessaire.' } else { '' }))
    } finally {
        Remove-Item $setup -Force -ErrorAction SilentlyContinue
    }
}

Step 'Service EmberDeckCpuSensor'
Stop-SensorService
New-Item -ItemType Directory -Force $Target | Out-Null
Copy-Item (Join-Path $Source '*') $Target -Recurse -Force
Write-Host "Fichiers copiés dans $Target"
if (-not $existing) {
    Invoke-Sc @('create', $ServiceName, 'binPath=', "`"$Image`"", 'start=', 'auto', 'DisplayName=', 'EmberDeck CPU-Sensor')
    Write-Host 'Service créé.'
} else {
    Invoke-Sc @('config', $ServiceName, 'start=', 'auto')
}
# Always a quoted path: PowerShell 5.1 can drop the quotes on the way to sc.exe, and an unquoted path with spaces
# lets Windows try C:\Program.exe first.
Set-ItemProperty $ServiceKey -Name ImagePath -Value "`"$Image`"" -Type ExpandString
Invoke-Sc @('description', $ServiceName, 'Lit la température du processeur pour EmberDeck (version perso).')
Invoke-Sc @('failure', $ServiceName, 'reset=', '86400', 'actions=', 'restart/5000/restart/30000')
Invoke-Sc @('start', $ServiceName) -ok 0, 1056
(Get-Service $ServiceName).WaitForStatus('Running', [TimeSpan]::FromSeconds(20))
Write-Host 'Service démarré.'

Step 'Premier relevé'
Start-Sleep -Seconds 4
$state = Get-Service $ServiceName
Write-Host "État du service : $($state.Status)"
Write-Host "`nTerminé. Dans EmberDeck, la température CPU apparaît sous l'utilisation CPU après quelques secondes." -ForegroundColor Green
Write-Host 'Si elle manque encore, redémarre Windows (le pilote PawnIO peut en avoir besoin).'
