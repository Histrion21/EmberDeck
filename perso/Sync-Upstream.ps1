<#
.SYNOPSIS
  Récupère la dernière version officielle d'EmberDeck, la fusionne dans la branche perso, puis recompile.

.DESCRIPTION
  Branches :
    main  = copie exacte du projet officiel (upstream/main), jamais modifiée à la main
    perso = main + tes widgets et modifications

  Par défaut, la fusion se fait sur le dernier tag de version officielle (vX.Y.Z), qui est plus stable
  que main. Utilise -Main pour prendre la toute dernière modification de main à la place.

.EXAMPLE
  powershell -File perso\Sync-Upstream.ps1
  powershell -File perso\Sync-Upstream.ps1 -Main
  powershell -File perso\Sync-Upstream.ps1 -NoBuild
#>
param(
    [switch]$Main,     # fusionner upstream/main au lieu du dernier tag de version
    [switch]$NoBuild,  # ne pas recompiler après la fusion
    [switch]$Push      # pousser main et perso vers ton fork (remote "origin")
)

$ErrorActionPreference = 'Stop'
$repo = Split-Path -Parent $PSScriptRoot
Set-Location $repo

function Invoke-Git { git @args; if ($LASTEXITCODE -ne 0) { throw "git $args a échoué" } }

# 1. Rien de non commité, sinon la fusion pourrait mélanger ton travail en cours
if (git status --porcelain) {
    throw "Tu as des modifications non commitées. Commite-les (ou 'git stash') avant de synchroniser."
}

# 2. Récupérer le projet officiel
Write-Host "→ Récupération du projet officiel…" -ForegroundColor Cyan
Invoke-Git fetch upstream --tags --prune

if ($Main) {
    $target = 'upstream/main'
} else {
    $target = git tag --list 'v*' --sort=-v:refname | Select-Object -First 1
    if (-not $target) { throw "Aucun tag de version trouvé." }
}
Write-Host "→ Cible : $target" -ForegroundColor Cyan

# 3. main = copie fidèle du projet officiel
Invoke-Git checkout main
Invoke-Git merge --ff-only upstream/main

# 4. Fusion dans perso
Invoke-Git checkout perso
git merge --no-edit $target
if ($LASTEXITCODE -ne 0) {
    Write-Host ""
    Write-Host "⚠ Conflit de fusion. Fichiers concernés :" -ForegroundColor Yellow
    git diff --name-only --diff-filter=U
    Write-Host "Résous-les (ou demande à Claude), puis : git add . ; git commit" -ForegroundColor Yellow
    Write-Host "Pour annuler la fusion : git merge --abort" -ForegroundColor Yellow
    exit 1
}

# 5. Recompiler
if (-not $NoBuild) {
    $env:PATH = "C:\Program Files\dotnet;$env:PATH"
    Write-Host "→ Interface…" -ForegroundColor Cyan
    npm ci --prefix src/ui --ignore-scripts;  if ($LASTEXITCODE) { throw "npm ci a échoué" }
    npm run build --prefix src/ui;            if ($LASTEXITCODE) { throw "build UI a échoué" }
    Write-Host "→ Hôte .NET…" -ForegroundColor Cyan
    dotnet build EmberDeck.slnx -v quiet;     if ($LASTEXITCODE) { throw "dotnet build a échoué" }
}

# 6. Pousser vers ton fork
if ($Push) {
    if (-not (git remote | Select-String -SimpleMatch 'origin')) { throw "Pas de remote 'origin' (ton fork)." }
    Invoke-Git push origin main perso
}

Write-Host ""
Write-Host "✔ EmberDeck perso est à jour avec $target" -ForegroundColor Green
