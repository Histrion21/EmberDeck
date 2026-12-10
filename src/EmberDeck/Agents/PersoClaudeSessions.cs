using System.IO;
using System.Text.Json.Nodes;
using EmberDeck.Services;

namespace EmberDeck.Agents;

/// <summary>
/// Perso: keeps the observed Claude Code sessions (terminal and desktop, not the ones EmberDeck runs itself) across
/// restarts, so "Recent tasks" and the AI center still list them. Last 7 days, at most 50, in claude-sessions.json
/// in the data folder. Sessions that were busy when EmberDeck closed come back as completed: a session that is
/// still alive turns busy again with its next hook.
/// </summary>
internal static class PersoClaudeSessions
{
    private const string FileName = "claude-sessions.json";
    private static readonly TimeSpan Keep = TimeSpan.FromDays(7);
    private const int Max = 50;
    private static string? _saved;

    private static DateTimeOffset When(JsonNode session)
    {
        foreach (var key in new[] { "updatedAt", "startedAt" })
            try { if (session[key] is JsonValue value && value.TryGetValue<DateTimeOffset>(out var time)) return time; } catch { }
        return DateTimeOffset.MinValue;
    }

    private static IEnumerable<JsonNode> Recent(IEnumerable<JsonNode> sessions) => sessions
        .Where(s => s["owned"]?.GetValue<bool>() != true && DateTimeOffset.UtcNow - When(s) < Keep)
        .OrderByDescending(When).Take(Max);

    /// <summary>Call once after the telemetry was created.</summary>
    public static void Load(Dictionary<string, JsonNode> sessions)
    {
        if (!AppPaths.Perso) return; // only the personal build (--perso), never tests or other copies
        try
        {
            var path = AppPaths.FilePath(FileName);
            if (!File.Exists(path) || new FileInfo(path).Length > 5_000_000) return;
            if (JsonNode.Parse(File.ReadAllText(path)) is not JsonArray list) return;
            foreach (var item in Recent(list.OfType<JsonObject>().Select(x => x.DeepClone())))
            {
                var id = item["id"]?.GetValue<string>();
                if (string.IsNullOrEmpty(id) || id.Length > 128 || item["cwd"] is not JsonValue || sessions.ContainsKey(id)) continue;
                if (item["status"]?.GetValue<string>() is "running" or "waiting" or "starting") item["status"] = "completed";
                sessions[id] = item;
            }
            _saved = Serialize(sessions);
        }
        catch { /* a damaged file only means an empty list */ }
    }

    /// <summary>Call with the session list (under the adapter's lock); writes only when something changed.</summary>
    public static void Save(Dictionary<string, JsonNode> sessions)
    {
        if (!AppPaths.Perso) return;
        try
        {
            var json = Serialize(sessions);
            if (json == _saved) return;
            var path = AppPaths.FilePath(FileName);
            var temp = path + ".tmp";
            File.WriteAllText(temp, json);
            File.Move(temp, path, true);
            _saved = json;
        }
        catch { /* try again with the next snapshot */ }
    }

    private static string Serialize(Dictionary<string, JsonNode> sessions) =>
        new JsonArray(Recent(sessions.Values).Select(s => (JsonNode?)s.DeepClone()).ToArray()).ToJsonString();
}
