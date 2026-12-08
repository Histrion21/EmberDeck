param([Parameter(Mandatory=$true)][string]$PipeName)
$ErrorActionPreference = 'Stop'
[Console]::InputEncoding = [Text.UTF8Encoding]::new($false)
[Console]::OutputEncoding = [Text.UTF8Encoding]::new($false)
$eventJson = [Console]::In.ReadToEnd()
$hookEvent = $eventJson | ConvertFrom-Json
try {
    $pipe = [IO.Pipes.NamedPipeClientStream]::new('.', $PipeName, [IO.Pipes.PipeDirection]::InOut)
    $pipe.Connect(3000)
    # Only EmberDeck of this Windows account (or an elevated one) may receive the event and answer approvals.
    $owner = $pipe.GetAccessControl().GetOwner([Security.Principal.SecurityIdentifier])
    if ($owner.Value -ne [Security.Principal.WindowsIdentity]::GetCurrent().User.Value -and $owner.Value -ne 'S-1-5-32-544') { throw 'Pipe not owned by this user' }
    $writer = [IO.StreamWriter]::new($pipe, [Text.UTF8Encoding]::new($false), 8192, $true)
    $writer.AutoFlush = $true
    $reader = [IO.StreamReader]::new($pipe, [Text.UTF8Encoding]::new($false))
    $writer.WriteLine(($hookEvent | ConvertTo-Json -Compress -Depth 30))
    $read = $reader.ReadLineAsync()
    if (!$read.Wait(550000)) { throw 'EmberDeck response timeout' }
    if (!$read.Result) { throw 'EmberDeck connection closed' }
    [Console]::Out.WriteLine($read.Result)
} catch {
    if ($hookEvent.hook_event_name -eq 'PermissionRequest') {
        [Console]::Out.WriteLine('{"hookSpecificOutput":{"hookEventName":"PermissionRequest","decision":{"behavior":"deny","message":"EmberDeck is unavailable; no approval granted."}}}')
    } else { [Console]::Out.WriteLine('{}') }
} finally {
    # Writer first: it flushes into the pipe, which the reader closes. A failing clean-up must not turn the answer
    # already written above into a hook error (exit code 1 makes Claude ignore it).
    foreach ($item in @($writer, $reader, $pipe)) { if ($item) { try { $item.Dispose() } catch { } } }
}
