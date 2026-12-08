using System.Runtime.InteropServices;
using Microsoft.Win32;

namespace EmberDeck.Services;

/// <summary>
/// Keeps the Windows taskbar off the EmberDeck panel. Windows 11 shows a taskbar on every display by
/// default ("Taskleiste auf allen Bildschirmen anzeigen"); on the panel it covers the dock whenever
/// another window has the focus and slides in on an upward swipe. While the option is on and the panel
/// is a secondary display, EmberDeck turns that Windows setting off (remembering the previous value so
/// switching the option off restores it) and hides a secondary taskbar that still sits on the panel
/// until Explorer restarts. A taskbar on the primary display cannot be removed; Windows hides it there
/// while EmberDeck is the full-screen foreground window.
/// </summary>
public static class TaskbarService
{
    private const string AdvancedKey = @"Software\Microsoft\Windows\CurrentVersion\Explorer\Advanced";
    private const string Value = "MMTaskbarEnabled";
    private static readonly List<IntPtr> Hidden = [];
    /// <summary>Previous Windows value ("none" = not set), also read by the uninstaller to restore it.</summary>
    private static string StatePath => AppPaths.FilePath("taskbar-previous.txt");

    public static void Apply(IntPtr window, bool enabled)
    {
        try
        {
            if (!enabled) { Restore(); return; }
            var monitor = MonitorFromWindow(window, 2);
            if (monitor == IntPtr.Zero || IsPrimary(monitor)) return;
            using (var key = Registry.CurrentUser.CreateSubKey(AdvancedKey))
            {
                var current = key.GetValue(Value);
                if (current is not int set || set != 0)
                {
                    if (!File.Exists(StatePath)) File.WriteAllText(StatePath, current is int value ? value.ToString(System.Globalization.CultureInfo.InvariantCulture) : "none");
                    key.SetValue(Value, 0, RegistryValueKind.DWord);
                }
            }
            // The running Explorer only reads the setting on restart: hide its taskbar on the panel now.
            for (var tray = FindWindowEx(IntPtr.Zero, IntPtr.Zero, "Shell_SecondaryTrayWnd", null); tray != IntPtr.Zero; tray = FindWindowEx(IntPtr.Zero, tray, "Shell_SecondaryTrayWnd", null))
                if (MonitorFromWindow(tray, 2) == monitor && IsWindowVisible(tray)) { ShowWindow(tray, 0); if (!Hidden.Contains(tray)) Hidden.Add(tray); }
        }
        catch (Exception ex) when (ex is IOException or UnauthorizedAccessException or System.Security.SecurityException) { Log.Error("taskbar", ex); }
    }

    /// <summary>Gives back what EmberDeck changed: the Windows setting and any taskbar it hid.</summary>
    public static void Restore()
    {
        foreach (var tray in Hidden) if (IsWindow(tray)) ShowWindow(tray, 8);
        Hidden.Clear();
        if (!File.Exists(StatePath)) return;
        var previous = File.ReadAllText(StatePath).Trim();
        using (var key = Registry.CurrentUser.CreateSubKey(AdvancedKey))
        {
            if (int.TryParse(previous, out var value)) key.SetValue(Value, value, RegistryValueKind.DWord);
            else key.DeleteValue(Value, false);
        }
        File.Delete(StatePath);
    }

    private static bool IsPrimary(IntPtr monitor)
    {
        var info = new MonitorInfo { Size = Marshal.SizeOf<MonitorInfo>() };
        return GetMonitorInfo(monitor, ref info) && (info.Flags & 1) != 0;
    }

    [StructLayout(LayoutKind.Sequential)] private struct Rect { public int Left, Top, Right, Bottom; }
    [StructLayout(LayoutKind.Sequential)] private struct MonitorInfo { public int Size; public Rect Monitor, Work; public uint Flags; }
    [DllImport("user32.dll")] private static extern IntPtr MonitorFromWindow(IntPtr window, uint flags);
    [DllImport("user32.dll")] private static extern bool GetMonitorInfo(IntPtr monitor, ref MonitorInfo info);
    [DllImport("user32.dll", CharSet = CharSet.Unicode)] private static extern IntPtr FindWindowEx(IntPtr parent, IntPtr after, string className, string? title);
    [DllImport("user32.dll")] private static extern bool ShowWindow(IntPtr window, int command);
    [DllImport("user32.dll")] private static extern bool IsWindowVisible(IntPtr window);
    [DllImport("user32.dll")] private static extern bool IsWindow(IntPtr window);
}
