namespace EmberDeck.Services;

/// <summary>
/// French for the host's own windows (perso). Keyed by the English text of <see cref="Loc.T"/>, so the existing
/// calls stay untouched; a text that is missing here (new in an update) is shown in English.
/// </summary>
internal static class LocFr
{
    private static readonly Dictionary<string, string> Texts = new(StringComparer.Ordinal)
    {
        ["EmberDeck could not start"] = "EmberDeck n'a pas pu démarrer",
        ["EmberDeck diagnostics"] = "Diagnostic EmberDeck",
        ["Diagnostics"] = "Diagnostic",
        ["EmberDeck profile"] = "Profil EmberDeck",
        ["Choose project folder"] = "Choisir le dossier du projet",
        ["Scripts"] = "Scripts",
        ["Programs and shortcuts"] = "Programmes et raccourcis",
        ["Raster images"] = "Images matricielles",
        ["Choose video as background"] = "Choisir une vidéo comme fond",
        ["Choose picture as background"] = "Choisir une image comme fond",
        ["Pictures"] = "Images",
        ["Folder with pictures for the slideshow"] = "Dossier d'images pour le diaporama",
        ["Run action chain?"] = "Exécuter la chaîne d'actions ?",
        ["Run action?"] = "Exécuter l'action ?",
        ["Show EmberDeck"] = "Afficher EmberDeck",
        ["Quit EmberDeck"] = "Quitter EmberDeck",
    };

    public static string T(string english) => Texts.TryGetValue(english, out var french) ? french : english;
}
