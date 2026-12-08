using System.Runtime.InteropServices;

namespace EmberDeck.Services;

/// <summary>
/// Keeps the mouse cursor where the real mouse left it while the touch panel is used. Windows moves the
/// cursor to every touch point; a low-level mouse hook remembers the position of real mouse input
/// (touch- and pen-promoted mouse events carry the MI_WP_SIGNATURE in dwExtraInfo) and moves the cursor
/// back shortly after a touch ends. The hook runs on its own thread with its own message loop so that
/// mouse input on the whole system never waits for the dashboard's UI thread.
/// </summary>
public sealed class TouchCursorGuard : IDisposable
{
    private const int WhMouseLowLevel = 14, WmQuit = 0x0012;
    private const ulong SignatureMask = 0xFFFFFF00, PenOrTouchSignature = 0xFF515700;
    private readonly Thread _thread;
    private readonly System.Threading.Timer _restore;
    private readonly HookProc _proc;
    private uint _threadId;
    private Point _real;
    private volatile bool _haveReal;
    /// <summary>Off: Windows behaves as usual (cursor follows touches).</summary>
    public volatile bool Enabled = true;

    public TouchCursorGuard()
    {
        _proc = Hook;
        _restore = new System.Threading.Timer(_ => Restore());
        if (GetCursorPos(out var start)) { _real = start; _haveReal = true; }
        _thread = new Thread(Run) { IsBackground = true, Name = "EmberDeck touch cursor guard" };
        _thread.Start();
    }

    /// <summary>A touch on the dashboard ended (also reported by the UI, in case no mouse events were promoted).</summary>
    public void TouchEnded() { if (Enabled) _restore.Change(120, Timeout.Infinite); }

    /// <summary>True for mouse events Windows synthesised from touch or pen input.</summary>
    public static bool IsPenOrTouch(nuint extraInfo) => ((ulong)extraInfo & SignatureMask) == PenOrTouchSignature;

    private void Run()
    {
        _threadId = GetCurrentThreadId();
        var hook = SetWindowsHookEx(WhMouseLowLevel, _proc, GetModuleHandle(null), 0);
        if (hook == IntPtr.Zero) { Log.Error("touch-cursor", new InvalidOperationException("Maus-Hook nicht verfügbar: " + Marshal.GetLastWin32Error())); return; }
        try { while (GetMessage(out var message, IntPtr.Zero, 0, 0) > 0) { TranslateMessage(ref message); DispatchMessage(ref message); } }
        finally { UnhookWindowsHookEx(hook); }
    }

    private IntPtr Hook(int code, IntPtr wParam, IntPtr lParam)
    {
        if (code >= 0)
        {
            var info = Marshal.PtrToStructure<LowLevelMouse>(lParam);
            if (!IsPenOrTouch(info.ExtraInfo)) { _real = info.Point; _haveReal = true; }
            else if (Enabled) _restore.Change(120, Timeout.Infinite); // restarts while the finger keeps moving
        }
        return CallNextHookEx(IntPtr.Zero, code, wParam, lParam);
    }

    private void Restore()
    {
        if (!Enabled || !_haveReal) return;
        if (GetCursorPos(out var now) && now.X == _real.X && now.Y == _real.Y) return;
        SetCursorPos(_real.X, _real.Y);
    }

    public void Dispose()
    {
        _restore.Dispose();
        if (_threadId != 0) PostThreadMessage(_threadId, WmQuit, IntPtr.Zero, IntPtr.Zero);
    }

    [StructLayout(LayoutKind.Sequential)] private struct Point { public int X, Y; }
    [StructLayout(LayoutKind.Sequential)] private struct LowLevelMouse { public Point Point; public uint MouseData, Flags, Time; public nuint ExtraInfo; }
    [StructLayout(LayoutKind.Sequential)] private struct Message { public IntPtr Window; public uint Id; public IntPtr WParam, LParam; public uint Time; public Point Point; }
    private delegate IntPtr HookProc(int code, IntPtr wParam, IntPtr lParam);
    [DllImport("user32.dll", SetLastError = true)] private static extern IntPtr SetWindowsHookEx(int id, HookProc proc, IntPtr module, uint threadId);
    [DllImport("user32.dll")] private static extern bool UnhookWindowsHookEx(IntPtr hook);
    [DllImport("user32.dll")] private static extern IntPtr CallNextHookEx(IntPtr hook, int code, IntPtr wParam, IntPtr lParam);
    [DllImport("user32.dll")] private static extern int GetMessage(out Message message, IntPtr window, uint min, uint max);
    [DllImport("user32.dll")] private static extern bool TranslateMessage(ref Message message);
    [DllImport("user32.dll")] private static extern IntPtr DispatchMessage(ref Message message);
    [DllImport("user32.dll")] private static extern bool PostThreadMessage(uint thread, int message, IntPtr wParam, IntPtr lParam);
    [DllImport("user32.dll")] private static extern bool GetCursorPos(out Point point);
    [DllImport("user32.dll")] private static extern bool SetCursorPos(int x, int y);
    [DllImport("kernel32.dll")] private static extern uint GetCurrentThreadId();
    [DllImport("kernel32.dll", CharSet = CharSet.Unicode)] private static extern IntPtr GetModuleHandle(string? name);
}
