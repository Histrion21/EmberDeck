# Lance ta version perso d'EmberDeck avec un dossier de données séparé (C:\Dev\EmberDeck-devdata).
# Ce mode ne touche pas à ton installation officielle et ne déclenche jamais de mise à jour automatique.
# --perso : ce n'est pas une copie de test, donc les limites Claude sont lues (mini-requête toutes les 15 min).
param([string]$DataDir = 'C:\Dev\EmberDeck-devdata')

$exe = Join-Path (Split-Path -Parent $PSScriptRoot) 'src\EmberDeck\bin\Debug\net10.0-windows10.0.19041.0\EmberDeck.exe'
if (-not (Test-Path $exe)) { throw "Pas encore compilé : lance d'abord perso\Sync-Upstream.ps1 (ou dotnet build EmberDeck.slnx)." }
Start-Process $exe -ArgumentList "--data-dir=$DataDir", "--perso"
