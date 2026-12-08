using System.Runtime.InteropServices;

namespace EmberDeck.Services;

/// <summary>
/// Windows takes swipes from the screen edges on touch displays (taskbar from the bottom, notification centre
/// from the right). The documented window property PKEY_EdgeGesture_DisableTouchWhenFullscreen gives those
/// swipes to a full-screen window instead, so the dashboard's own edge gestures work on the panel.
/// </summary>
public static class EdgeGestures
{
    private static readonly Guid PropertyStoreId = new("886D8EEB-8CF2-4446-8D02-CDBA1DBDCF99");
    private static readonly Guid EdgeGestureFormat = new("32CE38B2-2C9A-41B1-9BC5-B3784394AA44");
    private const ushort VtBool = 11;

    /// <summary>Returns false when Windows refused the property (the window then behaves as before).</summary>
    public static bool DisableWhenFullscreen(IntPtr window, bool disable = true)
    {
        var iid = PropertyStoreId;
        if (SHGetPropertyStoreForWindow(window, ref iid, out var store) != 0 || store == null) return false;
        try
        {
            var key = new PropertyKey { FormatId = EdgeGestureFormat, PropertyId = 2 };
            var value = new PropVariant { Type = VtBool, Bool = (short)(disable ? -1 : 0) };
            return store.SetValue(ref key, ref value) == 0 && store.Commit() == 0;
        }
        finally { Marshal.ReleaseComObject(store); }
    }

    [StructLayout(LayoutKind.Sequential)] private struct PropertyKey { public Guid FormatId; public uint PropertyId; }
    [StructLayout(LayoutKind.Explicit, Size = 24)] private struct PropVariant { [FieldOffset(0)] public ushort Type; [FieldOffset(8)] public short Bool; }
    [ComImport, Guid("886D8EEB-8CF2-4446-8D02-CDBA1DBDCF99"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
    private interface IPropertyStore
    {
        [PreserveSig] int GetCount(out uint count);
        [PreserveSig] int GetAt(uint index, out PropertyKey key);
        [PreserveSig] int GetValue(ref PropertyKey key, out PropVariant value);
        [PreserveSig] int SetValue(ref PropertyKey key, ref PropVariant value);
        [PreserveSig] int Commit();
    }
    [DllImport("shell32.dll")] private static extern int SHGetPropertyStoreForWindow(IntPtr window, ref Guid iid, [MarshalAs(UnmanagedType.Interface)] out IPropertyStore? store);
}
