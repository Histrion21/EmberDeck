using System.ComponentModel;

namespace EmberDeck.Services;

/// <summary>Windows refused to start a program because of application control: Smart App Control, App Control for
/// Business or AppLocker. Windows' own text for it names neither the cause nor what to do. The texts stay German; the
/// interface translates them (src/ui/src/locales/en-host.ts).</summary>
public static class AppControl
{
    /// <summary>ERROR_SYSTEM_INTEGRITY_POLICY_VIOLATION: Smart App Control or App Control for Business.</summary>
    public const int PolicyViolation = 4551;
    /// <summary>ERROR_ACCESS_DISABLED_BY_POLICY: AppLocker or a software restriction policy.</summary>
    public const int DisabledByPolicy = 1260;
    public const string Message = "Windows hat den Programmstart blockiert (Smart App Control oder eine andere Windows-Richtlinie). Unbekannte oder nicht signierte Programme startet Windows dann nicht.";
    public const string UpdateMessage = "Update nicht installiert: Windows hat den Installer blockiert (Smart App Control oder eine andere Windows-Richtlinie). Nichts wurde verändert.";

    public static bool Blocked(Exception? error)
    {
        for (var current = error; current != null; current = current.InnerException)
            if (current is Win32Exception { NativeErrorCode: PolicyViolation or DisabledByPolicy }) return true;
        return false;
    }

    /// <summary>The text for the dashboard: the explanation above for a blocked start, otherwise the error's own message.</summary>
    public static string Describe(Exception error) => Blocked(error) ? Message : error.Message;
}
