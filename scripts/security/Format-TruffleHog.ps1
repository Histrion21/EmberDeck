# Reads TruffleHog JSON lines from stdin/file and prints findings WITHOUT the secret (detector, file, line, commit).
# TruffleHog itself has no redaction switch, so its raw output must never be shown or stored as is.
param([Parameter(Mandatory)][string]$Path, [string]$Out)
$rows = foreach ($line in Get-Content -LiteralPath $Path -Encoding utf8) {
    if (-not $line.StartsWith('{')) { continue }
    try { $j = $line | ConvertFrom-Json } catch { continue }
    if (-not $j.DetectorName) { continue }
    $meta = $j.SourceMetadata.Data
    $file = if ($meta.Git) { $meta.Git.file } else { $meta.Filesystem.file }
    $lineNo = if ($meta.Git) { $meta.Git.line } else { $meta.Filesystem.line }
    [pscustomobject]@{ detector = $j.DetectorName; verified = $j.Verified; file = $file; line = $lineNo; commit = $meta.Git.commit
        masked = if ($j.Raw) { $j.Raw.Substring(0, [Math]::Min(4, $j.Raw.Length)) + '…' } else { '' } }
}
if ($Out) { $rows | ConvertTo-Json -Depth 4 | Set-Content -LiteralPath $Out -Encoding utf8 }
$rows
