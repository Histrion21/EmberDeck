using System.Diagnostics;
using System.Runtime.InteropServices;
using System.Text;

namespace EmberDeck.Services;

public static class ActivityService
{
    private static string _lastForeground = "";
    public static object Read()
    {
        GetWindowThreadProcessId(GetForegroundWindow(), out var pid); var foreground = "";
        try { using var process = Process.GetProcessById((int)pid); foreground = process.ProcessName; } catch (ArgumentException) { }
        if (!foreground.Equals("EmberDeck", StringComparison.OrdinalIgnoreCase) && foreground.Length > 0) _lastForeground = foreground;
        foreground = _lastForeground;
        var input = new LastInput { Size = (uint)Marshal.SizeOf<LastInput>() }; GetLastInputInfo(ref input);
        var idleSeconds = unchecked((uint)Environment.TickCount - input.Time) / 1000;
        var processes = new HashSet<string>(StringComparer.OrdinalIgnoreCase);
        foreach (var process in Process.GetProcesses()) using (process) { try { processes.Add(process.ProcessName); } catch (InvalidOperationException) { } }
        return new { foreground, idleSeconds, processes = processes.ToArray() };
    }
    [StructLayout(LayoutKind.Sequential)] private struct LastInput { public uint Size, Time; }
    [DllImport("user32.dll")] private static extern bool GetLastInputInfo(ref LastInput input);
    [DllImport("user32.dll")] private static extern IntPtr GetForegroundWindow();
    [DllImport("user32.dll")] private static extern uint GetWindowThreadProcessId(IntPtr handle, out uint pid);
}

public sealed class DiscordService
{
    private readonly Dictionary<IntPtr, RectNative> _positions = [];
    public object[] Windows()
    {
        var windows = new List<object>();
        EnumWindows((handle, _) =>
        {
            if (!IsWindowVisible(handle)) return true;
            GetWindowThreadProcessId(handle, out var pid);
            try
            {
                using var process = Process.GetProcessById((int)pid);
                if (!process.ProcessName.Equals("Discord", StringComparison.OrdinalIgnoreCase) && !process.ProcessName.Equals("DiscordCanary", StringComparison.OrdinalIgnoreCase) && !process.ProcessName.Equals("DiscordPTB", StringComparison.OrdinalIgnoreCase)) return true;
                var title = new StringBuilder(512); GetWindowText(handle, title, title.Capacity);
                if (title.Length > 0) windows.Add(new { id = handle.ToInt64().ToString(), title = title.ToString(), process = process.ProcessName });
            }
            catch (Exception ex) when (ex is ArgumentException or InvalidOperationException) { }
            return true;
        }, IntPtr.Zero);
        return windows.ToArray();
    }
    public void Move(string id, string monitor)
    {
        if (!Windows().Any(x => JsonOptions.Node(x)["id"]?.GetValue<string>() == id)) throw new InvalidOperationException("Discord-Fenster ist nicht mehr verfügbar.");
        var handle = new IntPtr(long.Parse(id));
        if (!_positions.ContainsKey(handle) && GetWindowRect(handle, out var rect)) _positions[handle] = rect;
        var target = MonitorService.Find(monitor);
        SetWindowPos(handle, IntPtr.Zero, target.X, target.Y, target.Width, target.Height, 0x0040);
    }
    public void Restore()
    {
        foreach (var (handle, rect) in _positions) if (IsWindow(handle)) SetWindowPos(handle, IntPtr.Zero, rect.Left, rect.Top, rect.Right - rect.Left, rect.Bottom - rect.Top, 0x0014);
        _positions.Clear();
    }
    private delegate bool EnumCallback(IntPtr handle, IntPtr param);
    [StructLayout(LayoutKind.Sequential)] private struct RectNative { public int Left, Top, Right, Bottom; }
    [DllImport("user32.dll")] private static extern bool EnumWindows(EnumCallback callback, IntPtr param);
    [DllImport("user32.dll")] private static extern bool IsWindowVisible(IntPtr handle);
    [DllImport("user32.dll")] private static extern bool IsWindow(IntPtr handle);
    [DllImport("user32.dll")] private static extern uint GetWindowThreadProcessId(IntPtr handle, out uint pid);
    [DllImport("user32.dll", CharSet = CharSet.Unicode)] private static extern int GetWindowText(IntPtr handle, StringBuilder title, int max);
    [DllImport("user32.dll")] private static extern bool GetWindowRect(IntPtr handle, out RectNative rect);
    [DllImport("user32.dll")] private static extern bool SetWindowPos(IntPtr handle, IntPtr after, int x, int y, int width, int height, uint flags);
}
