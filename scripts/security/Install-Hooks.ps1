# Installs EmberDeck's security hooks (.githooks/pre-commit, .githooks/pre-push) into .git/hooks.
# Other hooks in .git/hooks (e.g. graphify's post-commit/post-checkout) stay untouched. A different pre-commit or
# pre-push that is already there is kept as <name>.before-emberdeck and reported; nothing is overwritten silently.
#   -Uninstall   removes EmberDeck's two hooks again (and restores a kept previous hook)
# Hooks are a local safety net and can be skipped with --no-verify; the CI workflow security.yml checks again.
param([switch]$Uninstall, [string]$Root = (Split-Path (Split-Path $PSScriptRoot -Parent) -Parent))
$ErrorActionPreference = 'Stop'
$hooks = (& git -C $Root rev-parse --git-path hooks).Trim()
if (-not [IO.Path]::IsPathRooted($hooks)) { $hooks = Join-Path $Root $hooks }
if (& git -C $Root config --get core.hooksPath) { Write-Warning 'core.hooksPath ist gesetzt: Git nutzt dann nicht .git/hooks. Hooks dort manuell einbinden.' }
New-Item -ItemType Directory -Force $hooks | Out-Null
$marker = 'EmberDeck pre-'
foreach ($name in 'pre-commit', 'pre-push') {
    $target = Join-Path $hooks $name
    $kept = "$target.before-emberdeck"
    $ours = (Test-Path -LiteralPath $target) -and ((Get-Content -LiteralPath $target -Raw) -match [regex]::Escape($marker))
    if ($Uninstall) {
        if ($ours) { Remove-Item -LiteralPath $target; Write-Host "$name entfernt" }
        if (Test-Path -LiteralPath $kept) { Move-Item -LiteralPath $kept $target; Write-Host "${name}: vorheriger Hook wiederhergestellt" }
        continue
    }
    if ((Test-Path -LiteralPath $target) -and -not $ours) { Move-Item -LiteralPath $target $kept -Force; Write-Warning "${name}: vorhandener Hook nach $(Split-Path $kept -Leaf) verschoben (nicht mehr aktiv)." }
    # LF line endings and no BOM: the hook is a POSIX shell script.
    $text = (Get-Content -LiteralPath (Join-Path $Root ".githooks/$name") -Raw).Replace("`r`n", "`n")
    [IO.File]::WriteAllText($target, $text, (New-Object Text.UTF8Encoding($false)))
    Write-Host "$name installiert"
}
