namespace EmberDeck.Services;

/// <summary>
/// Report for troubleshooting that a person can save and pass on. It holds states and counts only: no
/// tokens, addresses, locations, shortcut targets, prompts, track titles, names of people or file contents.
/// </summary>
public static class DiagnosticReport
{
    public static JsonObject Build(JsonNode? snapshot, JsonNode? profile, IEnumerable<string> logLines, object app)
    {
        static string? Text(JsonNode? node) { try { return node?.GetValue<string>(); } catch (InvalidOperationException) { return null; } }
        static bool Flag(JsonNode? node) { try { return node?.GetValue<bool>() == true; } catch (InvalidOperationException) { return false; } }
        static int Count(JsonNode? node) => node is JsonArray array ? array.Count : 0;

        var sensors = snapshot?["sensors"] as JsonArray;
        var monitors = new JsonArray();
        foreach (var monitor in snapshot?["monitors"] as JsonArray ?? [])
            monitors.Add(new JsonObject
            {
                ["width"] = monitor?["width"]?.DeepClone(), ["height"] = monitor?["height"]?.DeepClone(), ["scale"] = monitor?["scale"]?.DeepClone(),
                ["primary"] = monitor?["primary"]?.DeepClone(), ["portrait"] = monitor?["portrait"]?.DeepClone(),
            });
        var layouts = new JsonObject();
        foreach (var (mode, pages) in profile?["layouts"] as JsonObject ?? [])
        {
            var kinds = new SortedDictionary<string, int>();
            foreach (var page in pages as JsonArray ?? [])
                foreach (var widget in page?["widgets"] as JsonArray ?? [])
                    if (Text(widget?["kind"]) is { } kind) kinds[kind] = kinds.GetValueOrDefault(kind) + 1;
            layouts[mode] = new JsonObject { ["pages"] = Count(pages), ["widgets"] = JsonOptions.Node(kinds) };
        }
        var settings = profile?["settings"];
        return new JsonObject
        {
            ["report"] = "EmberDeck-Diagnose",
            ["createdAt"] = DateTimeOffset.UtcNow,
            ["app"] = JsonOptions.Node(app),
            ["windows"] = Environment.OSVersion.VersionString,
            ["webview"] = SafeWebViewVersion(),
            ["monitors"] = monitors,
            ["sensors"] = new JsonObject
            {
                ["count"] = sensors?.Count ?? 0,
                ["withValue"] = sensors?.Count(s => s?["value"] is JsonValue) ?? 0,
                ["error"] = Text(snapshot?["sensorError"]),
                ["cpuTemperature"] = Text(snapshot?["cpuTemperatureIssue"]) ?? "ok",
            },
            ["audio"] = new JsonObject { ["devices"] = Count(snapshot?["audio"]?["devices"]), ["sessions"] = Count(snapshot?["audio"]?["sessions"]), ["error"] = Text(snapshot?["audioError"]) },
            ["media"] = new JsonObject { ["available"] = Flag(snapshot?["media"]?["available"]), ["error"] = Text(snapshot?["mediaError"]) },
            ["integrations"] = new JsonObject
            {
                ["homeAssistant"] = Text(snapshot?["haStatus"]),
                ["codex"] = Text(snapshot?["codex"]?["status"]),
                ["claude"] = new JsonObject { ["installed"] = Flag(snapshot?["claude"]?["installed"]), ["status"] = Text(snapshot?["claude"]?["status"]) },
                ["discord"] = new JsonObject { ["ready"] = Flag(snapshot?["discord"]?["ready"]), ["message"] = Text(snapshot?["discord"]?["message"]) },
                ["weatherConfigured"] = Flag(settings?["weather"]?["enabled"]),
                ["network"] = Flag(snapshot?["network"]?["connected"]),
            },
            ["profile"] = new JsonObject
            {
                ["style"] = Text(settings?["style"]) ?? "ember",
                ["autoMode"] = Flag(settings?["autoMode"]),
                ["reducedMotion"] = Flag(settings?["reducedMotion"]),
                ["uiScale"] = settings?["uiScale"]?.DeepClone(),
                ["dock"] = settings?["dockItems"]?.DeepClone(),
                ["shortcuts"] = Count(profile?["shortcuts"]),
                ["layouts"] = layouts,
            },
            // Windows protection: Smart App Control state, signature, which parts are blocked and how that is known.
            ["security"] = SecurityCheck.ForDiagnostics(snapshot?["security"]),
            ["process"] = snapshot?["resources"]?.DeepClone(),
            // The log holds area, exception type and code only (see Log.Error).
            ["log"] = new JsonArray(logLines.TakeLast(200).Select(line => (JsonNode)JsonValue.Create(line)!).ToArray()),
        };
    }

    public static IEnumerable<string> ReadLog()
    {
        var path = Path.Combine(AppPaths.Root, "emberdeck.log");
        try { return File.Exists(path) ? File.ReadLines(path).TakeLast(200).ToArray() : []; }
        catch (IOException) { return []; }
    }

    private static string? SafeWebViewVersion()
    {
        try { return Microsoft.Web.WebView2.Core.CoreWebView2Environment.GetAvailableBrowserVersionString(); }
        catch (Exception ex) when (ex is Microsoft.Web.WebView2.Core.WebView2RuntimeNotFoundException or DllNotFoundException) { return null; }
    }
}
