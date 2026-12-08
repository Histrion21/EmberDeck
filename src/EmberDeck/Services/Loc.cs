using System.Globalization;

namespace EmberDeck.Services;

/// <summary>
/// Language of the host's own windows (file dialogs, confirmations, the start error). Texts sent to the interface
/// stay German on purpose: the interface compares some of them and translates them for display (src/ui/src/i18n.ts).
/// </summary>
public static class Loc
{
    /// <summary>Interface language chosen in the profile; without a profile (first run) the Windows display language.</summary>
    public static bool English { get; private set; } = !IsGerman(CultureInfo.CurrentUICulture.TwoLetterISOLanguageName);

    /// <summary>Follows the profile. A saved profile without a language is from before 0.17, when EmberDeck was German only.</summary>
    public static void Apply(JsonNode? profile)
    {
        if (profile == null) return;
        var value = profile["settings"]?["language"] is JsonValue v && v.TryGetValue<string>(out var s) ? s : null;
        English = value == "en";
    }

    public static string T(string german, string english) => English ? english : german;

    /// <summary>First-run language: "--language=de|en" from the setup, otherwise the Windows display language.</summary>
    public static string Initial(IEnumerable<string> args)
    {
        var chosen = args.FirstOrDefault(a => a.StartsWith("--language=", StringComparison.Ordinal))?["--language=".Length..];
        if (chosen is "de" or "en") return chosen;
        return IsGerman(CultureInfo.CurrentUICulture.TwoLetterISOLanguageName) ? "de" : "en";
    }

    private static bool IsGerman(string twoLetter) => string.Equals(twoLetter, "de", StringComparison.OrdinalIgnoreCase);
}
