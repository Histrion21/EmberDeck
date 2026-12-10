using System.Diagnostics;
using System.IO;

namespace EmberDeck.Services;

/// <summary>
/// Perso: read-only Git status for the "Git status" widget. Runs only "git status" and "git log -1" in a folder the
/// widget names (the current Claude session's folder or one set in the widget); never changes the repository.
/// </summary>
public static class PersoGit
{
    public static async Task<object> StatusAsync(string? folder)
    {
        if (string.IsNullOrWhiteSpace(folder) || folder.Length > 400 || !Path.IsPathFullyQualified(folder) || !Directory.Exists(folder))
            return new { ok = false, error = "folder" };
        var status = await RunAsync(folder, "status", "--porcelain=v2", "--branch");
        if (status is null) return new { ok = false, error = "git" };
        if (status.Value.Code != 0) return new { ok = false, error = "repo" };
        string? branch = null; int ahead = 0, behind = 0, changed = 0, untracked = 0, conflicts = 0; bool upstream = false;
        foreach (var line in status.Value.Output.Split('\n', StringSplitOptions.RemoveEmptyEntries))
        {
            if (line.StartsWith("# branch.head ")) branch = line[14..].Trim();
            else if (line.StartsWith("# branch.upstream ")) upstream = true;
            else if (line.StartsWith("# branch.ab "))
            {
                var parts = line[12..].Split(' ', StringSplitOptions.RemoveEmptyEntries);
                if (parts.Length == 2) { int.TryParse(parts[0].TrimStart('+'), out ahead); int.TryParse(parts[1].TrimStart('-'), out behind); }
            }
            else if (line.StartsWith("1 ") || line.StartsWith("2 ")) changed++;
            else if (line.StartsWith("u ")) conflicts++;
            else if (line.StartsWith("? ")) untracked++;
        }
        var log = await RunAsync(folder, "log", "-1", "--format=%s%x1f%ct");
        string? subject = null; long? when = null;
        if (log is { Code: 0 } && log.Value.Output.Split('\x1f') is [var s, var w]) { subject = Trim(s.Trim(), 120); if (long.TryParse(w.Trim(), out var seconds)) when = seconds; }
        var root = await RunAsync(folder, "rev-parse", "--show-toplevel");
        var name = root is { Code: 0 } ? Path.GetFileName(root.Value.Output.Trim().TrimEnd('/', '\\')) : Path.GetFileName(folder.TrimEnd('/', '\\'));
        return new { ok = true, repo = name, branch = branch == "(detached)" ? null : branch, upstream, ahead, behind, changed, untracked, conflicts, subject, when };
    }

    private static string Trim(string value, int max) => value.Length <= max ? value : value[..max] + "…";

    private static async Task<(int Code, string Output)?> RunAsync(string folder, params string[] args)
    {
        var start = new ProcessStartInfo("git") { UseShellExecute = false, CreateNoWindow = true, RedirectStandardOutput = true, RedirectStandardError = true, StandardOutputEncoding = System.Text.Encoding.UTF8 };
        start.ArgumentList.Add("-C"); start.ArgumentList.Add(folder);
        start.ArgumentList.Add("-c"); start.ArgumentList.Add("core.quotepath=false");
        foreach (var arg in args) start.ArgumentList.Add(arg);
        start.Environment["GIT_OPTIONAL_LOCKS"] = "0"; // read only: no index refresh lock
        try
        {
            using var process = Process.Start(start);
            if (process is null) return null;
            using var timeout = new CancellationTokenSource(TimeSpan.FromSeconds(5));
            var output = process.StandardOutput.ReadToEndAsync(timeout.Token);
            _ = process.StandardError.ReadToEndAsync(timeout.Token);
            try { await process.WaitForExitAsync(timeout.Token); }
            catch (OperationCanceledException) { try { process.Kill(true); } catch { } return null; }
            return (process.ExitCode, await output);
        }
        catch { return null; } // git not installed or not on PATH
    }
}
