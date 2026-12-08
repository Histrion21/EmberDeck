using System.Runtime.InteropServices;
using System.Net.NetworkInformation;
using LibreHardwareMonitor.Hardware;

namespace EmberDeck.Services;

public record SensorReading(string Id, string Name, string Group, string Kind, string Unit, double? Value);
public sealed class HardwareService : IDisposable
{
    private readonly Computer _computer = new() { IsCpuEnabled = true, IsGpuEnabled = true, IsMemoryEnabled = true, IsStorageEnabled = true, IsMotherboardEnabled = false, IsNetworkEnabled = false };
    private ulong _idle, _kernel, _user;
    private long _networkBytes;
    private DateTimeOffset _lastNetwork = DateTimeOffset.UtcNow;
    private bool _opened;
    public string? Error { get; private set; }
    public string? CpuTemperatureIssue { get; private set; }
    public SensorReading[] Read()
    {
        var readings = new List<SensorReading>();
        if (GetSystemTimes(out var idle, out var kernel, out var user))
        {
            var total = kernel - _kernel + user - _user;
            if (_kernel != 0 && total > 0) readings.Add(new("windows/cpu/load", "CPU gesamt", "Windows", "Load", "%", Math.Clamp(100d * (total - Math.Min(total, idle - _idle)) / total, 0, 100)));
            _idle = idle; _kernel = kernel; _user = user;
        }
        var memory = new MemoryStatus { Length = (uint)Marshal.SizeOf<MemoryStatus>() };
        if (GlobalMemoryStatusEx(ref memory))
        {
            readings.Add(new("windows/ram/load", "RAM belegt", "Windows", "Load", "%", memory.MemoryLoad));
            readings.Add(new("windows/ram/used", "RAM belegt", "Windows", "Data", "GB", (memory.TotalPhys - memory.AvailPhys) / 1073741824d));
            readings.Add(new("windows/ram/total", "RAM gesamt", "Windows", "Data", "GB", memory.TotalPhys / 1073741824d));
        }
        try
        {
            if (!_opened) { _computer.Open(); _opened = true; }
            foreach (var hardware in _computer.Hardware) ReadHardware(hardware, readings);
        }
        catch (Exception ex) { Error = "Einige Hardware-Sensoren sind nicht zugänglich. Windows-Messwerte bleiben verfügbar."; Log.Error("sensors", ex); }
        var packageIndex = readings.FindIndex(s => s.Id.StartsWith("/intelcpu/", StringComparison.Ordinal) && s.Kind == "Temperature" && s.Name == "CPU Package");
        var service = CpuSensorAccess.Read();
        if (service.Temperature is int temperature)
        {
            if (packageIndex < 0)
                readings.Add(new("/intelcpu/0/temperature/package", "CPU Package", "Intel CPU", "Temperature", "°C", temperature));
            else if (readings[packageIndex].Value == null)
                readings[packageIndex] = readings[packageIndex] with { Value = temperature };
        }
        var temperatures = readings.Where(s => (s.Id.StartsWith("/intelcpu/", StringComparison.Ordinal) || s.Id.StartsWith("/amdcpu/", StringComparison.Ordinal)) && s.Kind == "Temperature" && !s.Name.Contains("Distance", StringComparison.OrdinalIgnoreCase));
        CpuTemperatureIssue = temperatures.Any(s => s.Value != null) ? null : service.Issue;
        foreach (var drive in DriveInfo.GetDrives().Where(x => x.IsReady && x.DriveType == DriveType.Fixed))
            readings.Add(new("drive/" + drive.Name, drive.Name + " belegt", "Laufwerke", "Load", "%", 100d * (drive.TotalSize - drive.TotalFreeSpace) / drive.TotalSize));
        var now = DateTimeOffset.UtcNow;
        var bytes = NetworkInterface.GetAllNetworkInterfaces().Where(x => x.OperationalStatus == OperationalStatus.Up && x.NetworkInterfaceType != NetworkInterfaceType.Loopback).Sum(x => { var s = x.GetIPStatistics(); return s.BytesReceived + s.BytesSent; });
        if (_networkBytes > 0 && now > _lastNetwork && bytes >= _networkBytes)
            readings.Add(new("windows/network/rate", "Netzwerk gesamt", "Windows", "Throughput", "MB/s", (bytes - _networkBytes) / (now - _lastNetwork).TotalSeconds / 1_000_000));
        _networkBytes = bytes; _lastNetwork = now;
        return readings.ToArray();
    }
    private static void ReadHardware(IHardware hardware, List<SensorReading> readings)
    {
        hardware.Update();
        foreach (var sensor in hardware.Sensors)
        {
            var unit = sensor.SensorType switch { SensorType.Temperature => "°C", SensorType.Load or SensorType.Control or SensorType.Level => "%", SensorType.Power => "W", SensorType.Clock => "MHz", SensorType.Fan => "RPM", SensorType.Data => "GB", SensorType.SmallData => "MB", SensorType.Throughput => "B/s", SensorType.Voltage => "V", _ => sensor.SensorType.ToString() };
            readings.Add(new(sensor.Identifier.ToString(), sensor.Name, hardware.Name, sensor.SensorType.ToString(), unit, sensor.Value is float f && float.IsFinite(f) ? f : null));
        }
        foreach (var child in hardware.SubHardware) ReadHardware(child, readings);
    }
    public void Dispose() { _computer.Close(); }
    [DllImport("kernel32.dll")] private static extern bool GetSystemTimes(out ulong idle, out ulong kernel, out ulong user);
    [DllImport("kernel32.dll", SetLastError = true)] private static extern bool GlobalMemoryStatusEx(ref MemoryStatus status);
    [StructLayout(LayoutKind.Sequential)] private struct MemoryStatus { public uint Length, MemoryLoad; public ulong TotalPhys, AvailPhys, TotalPageFile, AvailPageFile, TotalVirtual, AvailVirtual, AvailExtendedVirtual; }
}
