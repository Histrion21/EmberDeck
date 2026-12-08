# Checks the public documentation like .github/workflows/docs.yml does:
#   markdownlint-cli2 (rules and files in .markdownlint-cli2.jsonc), pinned version, npm install scripts disabled
#   lychee (lychee.toml): local files and #anchors; with -External also every web link
#   no "OWNER/EmberDeck" placeholder left once the repository slug is set (-RequireSlug)
# Tools: Node.js (npx) and .tools/lychee (scripts/release/Install-ReleaseTools.ps1).
param([switch]$External, [switch]$RequireSlug)
$ErrorActionPreference = 'Stop'
$root = Split-Path (Split-Path $PSScriptRoot -Parent) -Parent
$markdownlintVersion = '0.24.2'
# Windows PowerShell 5.1 turns redirected stderr of native programs into errors (fatal under Stop): run them here.
function Invoke-Native([scriptblock]$Command) {
    $previous = $ErrorActionPreference; $ErrorActionPreference = 'Continue'
    try { & $Command 2>&1 | ForEach-Object { "$_" } } finally { $ErrorActionPreference = $previous }
}
$failed = 0
Push-Location -LiteralPath $root
try {
    $env:npm_config_ignore_scripts = 'true'
    Invoke-Native { npx --yes "markdownlint-cli2@$markdownlintVersion" } | Where-Object { $_ -notmatch '^(markdownlint-cli2 v|Finding:|Linting:|Summary:)' }
    if ($LASTEXITCODE) { $failed++; Write-Host 'FAIL  markdownlint' -ForegroundColor Red } else { Write-Host 'PASS  markdownlint' -ForegroundColor Green }

    $lychee = Join-Path $root '.tools/lychee/lychee.exe'
    if (-not (Test-Path $lychee)) { throw 'lychee missing: run scripts/release/Install-ReleaseTools.ps1' }
    $files = @('README.md', 'README.de.md', 'CHANGELOG.md', 'CONTRIBUTING.md', 'CODE_OF_CONDUCT.md', 'SECURITY.md', 'THIRD_PARTY_NOTICES.md') +
        @(Get-ChildItem docs -Filter *.md -File | Where-Object { $_.Name -notmatch '\.de\.md$|^RELEASE\.md$' } | ForEach-Object { "docs/$($_.Name)" })
    $lycheeArgs = @('--config', 'lychee.toml', '--no-progress')
    if (-not $External) { $lycheeArgs += '--offline' }
    Invoke-Native { & $lychee @lycheeArgs @files } | Where-Object { $_ -notmatch '^\s*$' }
    if ($LASTEXITCODE) { $failed++; Write-Host "FAIL  links ($(if ($External) { 'local and external' } else { 'local only; -External checks web links' }))" -ForegroundColor Red }
    else { Write-Host "PASS  links ($(if ($External) { 'local and external' } else { 'local; -External checks web links' }))" -ForegroundColor Green }

    $placeholders = @(Get-ChildItem -Recurse -File -Include *.md, *.yml -Path README.md, README.de.md, CHANGELOG.md, docs, .github |
        Select-String -SimpleMatch 'OWNER/EmberDeck' | ForEach-Object { "$($_.Path.Substring($root.Length + 1)):$($_.LineNumber)" })
    if ($placeholders.Count -and $RequireSlug) { $failed++; Write-Host "FAIL  repository placeholder OWNER/EmberDeck left in: $($placeholders -join ', ')" -ForegroundColor Red }
    elseif ($placeholders.Count) { Write-Host "NOTE  OWNER/EmberDeck placeholder in $($placeholders.Count) places (replace with the repository name)" -ForegroundColor Yellow }
} finally { Remove-Item Env:npm_config_ignore_scripts -ErrorAction SilentlyContinue; Pop-Location }
if ($failed) { exit 1 }
