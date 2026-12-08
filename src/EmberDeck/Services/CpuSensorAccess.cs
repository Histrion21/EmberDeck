using Microsoft.Win32;

namespace EmberDeck.Services;

internal static class CpuSensorAccess
{
    internal static (int? Temperature, string? Issue) Read()
    {
        try
        {
            using var machine = RegistryKey.OpenBaseKey(RegistryHive.LocalMachine, RegistryView.Registry64);
            using var key = machine.OpenSubKey(CpuSample.RegistryPath);
            if (key?.GetValue(CpuSample.ValueName) is not long sample)
                return (null, "Der CPU-Sensordienst liefert noch keinen Messwert. Das Windows-Setup richtet ihn automatisch ein.");
            long now = DateTimeOffset.UtcNow.ToUnixTimeSeconds();
            int? value = CpuSample.Read(sample, now);
            if (value.HasValue) return (value, null);
            return (null, now - (sample >> 8) is >= 0 and < 10 ? MissingReason() : "Der letzte Wert des CPU-Sensordienstes ist veraltet.");
        }
        catch (Exception ex) when (ex is UnauthorizedAccessException or IOException or System.Security.SecurityException)
        {
            return (null, "Der veröffentlichte Wert des CPU-Sensordienstes ist nicht lesbar.");
        }
    }

    /// <summary>Why the running service has no temperature: not an Intel processor, or the PawnIO driver is missing
    /// (the EmberDeck setup installs it for all users).</summary>
    private static string MissingReason()
    {
        if (!IntelCpu()) return "Die CPU-Temperatur misst der EmberDeck-Dienst derzeit nur bei Intel-Prozessoren.";
        if (!PawnIoInstalled()) return "Für die CPU-Temperatur fehlt der Treiber PawnIO. Das EmberDeck-Setup installiert ihn mit: Setup erneut ausführen (Reparieren).";
        return "Der CPU-Sensordienst läuft. Der Treiber liefert noch keine gültige Package-Temperatur.";
    }

    internal static bool IntelCpu()
    {
        try
        {
            using var machine = RegistryKey.OpenBaseKey(RegistryHive.LocalMachine, RegistryView.Registry64);
            using var key = machine.OpenSubKey(@"HARDWARE\DESCRIPTION\System\CentralProcessor\0");
            return key?.GetValue("VendorIdentifier") as string == "GenuineIntel";
        }
        catch (Exception ex) when (ex is UnauthorizedAccessException or IOException or System.Security.SecurityException) { return true; }
    }

    /// <summary>Same check as LibreHardwareMonitor: the PawnIO uninstall entry.</summary>
    internal static bool PawnIoInstalled()
    {
        foreach (var view in new[] { RegistryView.Registry64, RegistryView.Registry32 })
        {
            try
            {
                using var machine = RegistryKey.OpenBaseKey(RegistryHive.LocalMachine, view);
                using var key = machine.OpenSubKey(@"SOFTWARE\Microsoft\Windows\CurrentVersion\Uninstall\PawnIO");
                if (key != null) return true;
            }
            catch (Exception ex) when (ex is UnauthorizedAccessException or IOException or System.Security.SecurityException) { return true; }
        }
        return false;
    }
}
