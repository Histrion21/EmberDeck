param([string]$ClaudePath, [string]$ProjectPath, [string]$PluginPath, [string]$PromptPath, [string]$SessionId)
$ErrorActionPreference = 'Stop'
Set-Location -LiteralPath $ProjectPath
$promptText = Get-Content -LiteralPath $PromptPath -Raw -Encoding UTF8
Remove-Item -LiteralPath $PromptPath
try { & $ClaudePath --plugin-dir $PluginPath --session-id $SessionId --name EmberDeck -- $promptText }
finally {
    Remove-Item -LiteralPath (Join-Path $PluginPath '.claude-plugin/plugin.json'),(Join-Path $PluginPath 'hooks/hooks.json') -ErrorAction SilentlyContinue
    Remove-Item -LiteralPath (Join-Path $PluginPath '.claude-plugin'),(Join-Path $PluginPath 'hooks'),$PluginPath -ErrorAction SilentlyContinue
}
