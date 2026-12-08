using System.Diagnostics;
using System.Runtime.InteropServices;

namespace EmberDeck.Services;

/// <summary>PC actions for the power tiles: lock, sleep, hibernate, sign out, restart, shut down, screens off.</summary>
public static class PowerService
{
    public static readonly string[] Actions = ["lock", "sleep", "hibernate", "logoff", "restart", "shutdown", "displayoff"];

    public static bool Run(string action)
    {
        switch (action)
        {
            case "lock": return LockWorkStation();
            // Sleep/hibernate: SetSuspendState(hibernate, force=false, disableWakeEvent=false).
            case "sleep": return SetSuspendState(false, false, false);
            case "hibernate": return SetSuspendState(true, false, false);
            case "logoff": return Shutdown("/l");
            case "restart": return Shutdown("/r /t 0");
            case "shutdown": return Shutdown("/s /t 0");
            case "displayoff":
                // All monitors into power saving; any input wakes them again.
                SendMessage(new IntPtr(0xFFFF), 0x0112, new IntPtr(0xF170), new IntPtr(2));
                return true;
            default: throw new InvalidOperationException("Unbekannte PC-Aktion.");
        }
    }

    private static bool Shutdown(string arguments)
    {
        using var process = Process.Start(new ProcessStartInfo(Path.Combine(Environment.SystemDirectory, "shutdown.exe"), arguments) { UseShellExecute = false, CreateNoWindow = true });
        return process != null;
    }

    [DllImport("user32.dll")] [return: MarshalAs(UnmanagedType.Bool)] private static extern bool LockWorkStation();
    [DllImport("powrprof.dll")] [return: MarshalAs(UnmanagedType.Bool)]
    private static extern bool SetSuspendState([MarshalAs(UnmanagedType.Bool)] bool hibernate, [MarshalAs(UnmanagedType.Bool)] bool force, [MarshalAs(UnmanagedType.Bool)] bool disableWake);
    [DllImport("user32.dll", EntryPoint = "SendMessageW")] private static extern IntPtr SendMessage(IntPtr window, int message, IntPtr wParam, IntPtr lParam);
}
