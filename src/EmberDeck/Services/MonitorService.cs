using System.Runtime.InteropServices;
using System.Diagnostics;
using System.Windows;
using System.Windows.Interop;
using System.Windows.Threading;
using Screen = System.Windows.Forms.Screen;

namespace EmberDeck.Services;

/// <param name="Scale">Windows display scaling of that monitor (1 = 100 %).</param>
public record MonitorInfo(string Id, string DeviceName, bool Primary, int X, int Y, int Width, int Height, double Scale = 1, bool Portrait = false);
public static class MonitorService
{
    public static MonitorInfo[] Read() => Screen.AllScreens.Select(screen =>
    {
        var device = new DisplayDevice { Size = Marshal.SizeOf<DisplayDevice>() };
        var id = EnumDisplayDevices(screen.DeviceName, 0, ref device, 1) && !string.IsNullOrEmpty(device.DeviceId) ? device.DeviceId : screen.DeviceName;
        var b = screen.Bounds;
        return new MonitorInfo(id, screen.DeviceName, screen.Primary, b.X, b.Y, b.Width, b.Height, ScaleOf(b.X + b.Width / 2, b.Y + b.Height / 2), b.Height > b.Width);
    }).ToArray();
    private static double ScaleOf(int x, int y)
    {
        try { return GetDpiForMonitor(MonitorFromPoint(new PointNative { X = x, Y = y }, 2), 0, out var dpi, out _) == 0 && dpi > 0 ? Math.Round(dpi / 96d, 2) : 1; }
        catch (Exception ex) when (ex is DllNotFoundException or EntryPointNotFoundException) { return 1; }
    }
    public static MonitorInfo Find(string id) => Read().FirstOrDefault(x => x.Id == id) ?? throw new InvalidOperationException("Monitor ist nicht angeschlossen. Bitte erneut zuordnen.");
    public static void Place(Window window, MonitorInfo screen)
    {
        window.WindowState = WindowState.Normal;
        var handle = new WindowInteropHelper(window).EnsureHandle();
        SetWindowPos(handle, IntPtr.Zero, screen.X, screen.Y, screen.Width, screen.Height, 0x0010 | 0x0004);
    }
    public static uint? Brightness(string id, uint? value = null)
    {
        var screen = Find(id); var hMonitor = MonitorFromPoint(new PointNative { X = screen.X + screen.Width / 2, Y = screen.Y + screen.Height / 2 }, 2);
        if (!GetNumberOfPhysicalMonitorsFromHMONITOR(hMonitor, out var count) || count is 0 or > 16) return null;
        var monitors = new PhysicalMonitor[count];
        if (!GetPhysicalMonitorsFromHMONITOR(hMonitor, count, monitors)) return null;
        try
        {
            if (!GetMonitorBrightness(monitors[0].Handle, out var min, out var current, out var max) || max <= min) return null;
            if (value.HasValue && !SetMonitorBrightness(monitors[0].Handle, min + (uint)((max - min) * Math.Clamp(value.Value, 0, 100) / 100d))) throw new InvalidOperationException("Monitor lehnt DDC/CI-Helligkeitsänderung ab.");
            return value ?? (uint)((current - min) * 100d / (max - min));
        }
        finally { DestroyPhysicalMonitors(count, monitors); }
    }
    [StructLayout(LayoutKind.Sequential, CharSet = CharSet.Unicode)] private struct DisplayDevice { public int Size; [MarshalAs(UnmanagedType.ByValTStr, SizeConst = 32)] public string Name; [MarshalAs(UnmanagedType.ByValTStr, SizeConst = 128)] public string Description; public int Flags; [MarshalAs(UnmanagedType.ByValTStr, SizeConst = 128)] public string DeviceId; [MarshalAs(UnmanagedType.ByValTStr, SizeConst = 128)] public string Key; }
    [StructLayout(LayoutKind.Sequential)] private struct PointNative { public int X, Y; }
    [StructLayout(LayoutKind.Sequential, CharSet = CharSet.Unicode)] private struct PhysicalMonitor { public IntPtr Handle; [MarshalAs(UnmanagedType.ByValTStr, SizeConst = 128)] public string Description; }
    [DllImport("user32.dll", CharSet = CharSet.Unicode)] private static extern bool EnumDisplayDevices(string name, uint index, ref DisplayDevice device, uint flags);
    [DllImport("user32.dll")] private static extern bool SetWindowPos(IntPtr handle, IntPtr after, int x, int y, int width, int height, uint flags);
    [DllImport("user32.dll")] private static extern IntPtr MonitorFromPoint(PointNative point, uint flags);
    [DllImport("shcore.dll")] private static extern int GetDpiForMonitor(IntPtr monitor, int type, out uint dpiX, out uint dpiY);
    [DllImport("dxva2.dll")] private static extern bool GetNumberOfPhysicalMonitorsFromHMONITOR(IntPtr monitor, out uint count);
    [DllImport("dxva2.dll", CharSet = CharSet.Unicode)] private static extern bool GetPhysicalMonitorsFromHMONITOR(IntPtr monitor, uint count, [Out] PhysicalMonitor[] physical);
    [DllImport("dxva2.dll")] private static extern bool GetMonitorBrightness(IntPtr monitor, out uint min, out uint current, out uint max);
    [DllImport("dxva2.dll")] private static extern bool SetMonitorBrightness(IntPtr monitor, uint value);
    [DllImport("dxva2.dll")] private static extern bool DestroyPhysicalMonitors(uint count, PhysicalMonitor[] monitors);
}

public sealed class OledService : IDisposable
{
    private Process? _process;
    private EventWaitHandle? _heartbeat;
    private readonly DispatcherTimer _timer = new() { Interval = TimeSpan.FromSeconds(1) };
    public bool Active => _process is { HasExited: false };
    public OledService() { _timer.Tick += (_, _) => { if (Active) _heartbeat?.Set(); else Stop(); }; }
    public void Start(string targetId, IntPtr dashboardHandle, uint key = 0x4F, bool exitOnInput = false)
    {
        Stop(); var target = MonitorService.Find(targetId);
        var dashboard = Screen.FromHandle(dashboardHandle);
        if (target.DeviceName == dashboard.DeviceName) throw new InvalidOperationException("OLED-Schutz benötigt einen anderen Monitor als das Dashboard.");
        var name = "Local\\EmberDeck.Oled." + Guid.NewGuid().ToString("N");
        _heartbeat = new EventWaitHandle(false, EventResetMode.AutoReset, name);
        var start = new ProcessStartInfo(Environment.ProcessPath!) { UseShellExecute = false, CreateNoWindow = true };
        foreach (var arg in new[] { "--oled-overlay", target.Id, Environment.ProcessId.ToString(), name, key.ToString(), exitOnInput.ToString() }) start.ArgumentList.Add(arg);
        _process = Process.Start(start); _timer.Start();
    }
    public void Stop()
    {
        _timer.Stop();
        if (_process is { HasExited: false }) _process.Kill();
        _process?.Dispose(); _process = null; _heartbeat?.Dispose(); _heartbeat = null;
    }
    public void Dispose() => Stop();
}

public sealed class OledOverlay : Window
{
    private readonly DispatcherTimer _timer = new() { Interval = TimeSpan.FromMilliseconds(400) };
    private readonly EventWaitHandle _heartbeat;
    private readonly Process _parent;
    private DateTime _lastHeartbeat = DateTime.UtcNow;
    private readonly string _monitorId;
    private readonly bool _exitOnInput;
    private uint _lastInput;
    private readonly System.Windows.Controls.TextBlock _hint;
    private DateTime _hintUntil = DateTime.UtcNow.AddSeconds(10);
    private System.Windows.Point? _lastMouse;
    public OledOverlay(string[] args)
    {
        if (args.Length != 6) throw new ArgumentException("Ungültiger OLED-Aufruf.");
        _monitorId = args[1]; _parent = Process.GetProcessById(int.Parse(args[2]));
        _heartbeat = EventWaitHandle.OpenExisting(args[3]); _exitOnInput = bool.Parse(args[5]);
        Background = System.Windows.Media.Brushes.Black; WindowStyle = WindowStyle.None; ResizeMode = ResizeMode.NoResize;
        Topmost = true; ShowInTaskbar = false; ShowActivated = false; Cursor = System.Windows.Input.Cursors.None;
        // How to get the screen back: shown for 10 s after the start and again whenever the mouse moves, so a screen
        // turned black by accident never stays a mystery. Dim grey and only for moments: no burn-in risk.
        _hint = new System.Windows.Controls.TextBlock
        {
            Text = Loc.English
                ? "OLED protection is on\nClick, press Esc or Ctrl+Alt+Shift+O to end it.\nEmberDeck: menu bar → End OLED protection"
                : "OLED-Schutz ist aktiv\nKlicken, Esc oder Strg+Alt+Umschalt+O beendet ihn.\nEmberDeck: Menüleiste → OLED-Schutz beenden",
            Foreground = new System.Windows.Media.SolidColorBrush(System.Windows.Media.Color.FromRgb(0x8a, 0x84, 0x88)),
            FontSize = 22, TextAlignment = System.Windows.TextAlignment.Center, HorizontalAlignment = System.Windows.HorizontalAlignment.Center, VerticalAlignment = System.Windows.VerticalAlignment.Center,
            LineHeight = 34,
        };
        Content = _hint;
        MouseMove += (_, e) =>
        {
            var at = e.GetPosition(this);
            if (_lastMouse is { } last && (Math.Abs(at.X - last.X) > 3 || Math.Abs(at.Y - last.Y) > 3)) _hintUntil = DateTime.UtcNow.AddSeconds(4);
            _lastMouse = at;
        };
        MouseLeftButtonDown += (_, _) => Close();
        MouseRightButtonDown += (_, _) => Close();
        SourceInitialized += (_, _) =>
        {
            var handle = new WindowInteropHelper(this).Handle;
            HwndSource.FromHwnd(handle)?.AddHook((IntPtr hwnd, int message, IntPtr wparam, IntPtr lparam, ref bool handled) => { if (message == 0x0312) { handled = true; Close(); } return IntPtr.Zero; });
            if (!RegisterHotKey(handle, 1, 0x4007, uint.Parse(args[4]))) { Close(); return; }
            MonitorService.Place(this, MonitorService.Find(_monitorId));
            var input = new LastInput { Size = (uint)Marshal.SizeOf<LastInput>() }; GetLastInputInfo(ref input); _lastInput = input.Time;
            _timer.Start();
        };
        _timer.Tick += (_, _) =>
        {
            if (_heartbeat.WaitOne(0)) _lastHeartbeat = DateTime.UtcNow;
            var showHint = DateTime.UtcNow < _hintUntil;
            _hint.Visibility = showHint ? Visibility.Visible : Visibility.Hidden;
            Cursor = showHint ? System.Windows.Input.Cursors.Arrow : System.Windows.Input.Cursors.None;
            var input = new LastInput { Size = (uint)Marshal.SizeOf<LastInput>() }; GetLastInputInfo(ref input);
            if (_parent.HasExited || DateTime.UtcNow - _lastHeartbeat > TimeSpan.FromSeconds(5) || !MonitorService.Read().Any(x => x.Id == _monitorId) || (_exitOnInput && input.Time != _lastInput)) Close();
        };
        KeyDown += (_, e) => { if (e.Key == System.Windows.Input.Key.Escape) Close(); };
        Closed += (_, _) => { _timer.Stop(); UnregisterHotKey(new WindowInteropHelper(this).Handle, 1); _heartbeat.Dispose(); _parent.Dispose(); };
    }
    [StructLayout(LayoutKind.Sequential)] private struct LastInput { public uint Size, Time; }
    [DllImport("user32.dll")] private static extern bool GetLastInputInfo(ref LastInput info);
    [DllImport("user32.dll")] private static extern bool RegisterHotKey(IntPtr hwnd, int id, uint modifiers, uint key);
    [DllImport("user32.dll")] private static extern bool UnregisterHotKey(IntPtr hwnd, int id);
}
