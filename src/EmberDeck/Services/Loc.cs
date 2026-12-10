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

    /// <summary>French interface (perso): host texts come from <see cref="LocFr"/>, English where a text is missing.</summary>
    public static bool French { get; private set; } = IsFrench(CultureInfo.CurrentUICulture.TwoLetterISOLanguageName);

    /// <summary>Follows the profile. A saved profile without a language is from before 0.17, when EmberDeck was German only.</summary>
    public static void Apply(JsonNode? profile)
    {
        if (profile == null) return;
        var value = profile["settings"]?["language"] is JsonValue v && v.TryGetValue<string>(out var s) ? s : null;
        English = value is "en" or "fr";
        French = value == "fr";
    }

    public static string T(string german, string english) => French ? LocFr.T(english) : English ? english : german;

    /// <summary>Language code for web services (place names): "de", "en" or "fr".</summary>
    public static string Code => French ? "fr" : English ? "en" : "de";

    /// <summary>First-run language: "--language=de|en" from the setup, otherwise the Windows display language.</summary>
    public static string Initial(IEnumerable<string> args)
    {
        var chosen = args.FirstOrDefault(a => a.StartsWith("--language=", StringComparison.Ordinal))?["--language=".Length..];
        if (chosen is "de" or "en" or "fr") return chosen;
        var windows = CultureInfo.CurrentUICulture.TwoLetterISOLanguageName;
        return IsGerman(windows) ? "de" : IsFrench(windows) ? "fr" : "en";
    }

    private static bool IsGerman(string twoLetter) => string.Equals(twoLetter, "de", StringComparison.OrdinalIgnoreCase);
    private static bool IsFrench(string twoLetter) => string.Equals(twoLetter, "fr", StringComparison.OrdinalIgnoreCase);
}
