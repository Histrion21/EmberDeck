using System.Reflection;
using System.Runtime.InteropServices;
using Microsoft.Win32;

namespace EmberDeck.Services;

/// <summary>Facts about this copy of EmberDeck for the UI (setup, help, diagnostics). One version source: the project file.</summary>
public static class AppInfo
{
    public static string Version { get; } = (typeof(AppInfo).Assembly.GetCustomAttribute<AssemblyInformationalVersionAttribute>()?.InformationalVersion ?? "0.0.0").Split('+')[0];

    /// <summary>Installed for the current user only (no admin rights, no CPU sensor service).</summary>
    public static bool PerUser => AppContext.BaseDirectory.StartsWith(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), StringComparison.OrdinalIgnoreCase);

    public static bool CpuSensorService
    {
        get { try { using var key = Registry.LocalMachine.OpenSubKey(@"SYSTEM\CurrentControlSet\Services\EmberDeckCpuSensor"); return key != null; } catch (Exception ex) when (ex is System.Security.SecurityException or UnauthorizedAccessException) { return false; } }
    }

    /// <summary>Windows reports a ready touch digitizer (integrated or external).</summary>
    public static bool Touch
    {
        get { var value = GetSystemMetrics(94); return (value & 0x80) != 0 && (value & 0x03) != 0; }
    }

    /// <param name="redactPaths">For reports that leave the PC: the user folder is replaced, so no Windows user name is included.</param>
    /// <param name="language">First-run language for the setup: chosen in the installer or the Windows display language.</param>
    /// <param name="updates">Update mode chosen in the installer (TakeInstallerUpdateMode), applied once by the interface.</param>
    public static object Describe(bool firstRun, bool redactPaths = false, string? language = null, string? updates = null) => new
    {
        version = Version, firstRun, portable = AppPaths.Portable, isolated = AppPaths.Isolated,
        dataDir = redactPaths ? AppPaths.Root.Replace(Environment.GetFolderPath(Environment.SpecialFolder.UserProfile), "%USERPROFILE%") : AppPaths.Root,
        perUser = PerUser, cpuSensorService = CpuSensorService, touch = Touch, language, updates,
    };

    /// <summary>Where Setup leaves the update choice of an installation for the signed-in user (HKCU).</summary>
    public const string SettingsKey = @"Software\EmberDeck", UpdateModeValue = "UpdateMode";
    private static int _updateModeTaken;
    /// <summary>
    /// The update mode chosen in the installer ("auto" or "manual"), handed over once: read and removed on the first
    /// call, so a later change in the settings is never overwritten. Copies with their own data folder leave it alone.
    /// </summary>
    public static string? TakeInstallerUpdateMode()
    {
        if (AppPaths.Isolated || Interlocked.Exchange(ref _updateModeTaken, 1) == 1) return null;
        try
        {
            string? mode;
            using (var key = Registry.CurrentUser.OpenSubKey(SettingsKey, writable: true))
            {
                if (key?.GetValue(UpdateModeValue) is not string value) return null;
                mode = value;
                key.DeleteValue(UpdateModeValue, throwOnMissingValue: false);
                if (key.ValueCount > 0 || key.SubKeyCount > 0) return mode is "auto" or "manual" ? mode : null;
            }
            Registry.CurrentUser.DeleteSubKey(SettingsKey, throwOnMissingSubKey: false);
            return mode is "auto" or "manual" ? mode : null;
        }
        catch (Exception ex) when (ex is System.Security.SecurityException or UnauthorizedAccessException or IOException) { return null; }
    }

    [DllImport("user32.dll")] private static extern int GetSystemMetrics(int index);
}
