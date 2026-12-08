using System.Runtime.Intrinsics.X86;
using System.ServiceProcess;
using EmberDeck.Services;
using LibreHardwareMonitor.PawnIo;
using Microsoft.Win32;

ServiceBase.Run(new CpuSensorService());

internal sealed class CpuSensorService : ServiceBase
{
    private CancellationTokenSource? _stop;
    private Task? _poll, _frames;
    private FrameService? _frameService;

    public CpuSensorService() { ServiceName = CpuSample.ServiceName; AutoLog = false; }

    protected override void OnStart(string[] args)
    {
        // A volatile HKLM key stays in memory. Desktop users only need read access.
        using var machine = RegistryKey.OpenBaseKey(RegistryHive.LocalMachine, RegistryView.Registry64);
        var readings = machine.CreateSubKey(CpuSample.RegistryPath, true, RegistryOptions.Volatile);
        _stop = new CancellationTokenSource();
        _poll = Task.Run(() => SampleAsync(readings, _stop.Token));
        _frameService = new FrameService();
        _frames = Task.Run(() => _frameService.ServeAsync(_stop.Token));
    }

    private static async Task SampleAsync(RegistryKey readings, CancellationToken stop)
    {
        using (readings)
        {
            IntelMsr? reader = null;
            try
            {
                var vendor = X86Base.IsSupported ? X86Base.CpuId(0, 0) : default;
                bool intel = vendor.Ebx == 0x756e6547 && vendor.Edx == 0x49656e69 && vendor.Ecx == 0x6c65746e;
                while (!stop.IsCancellationRequested)
                {
                    int? temperature = null;
                    if (intel)
                    {
                        reader ??= new IntelMsr();
                        if (reader.ReadMsr(0x1A2, out ulong target) && reader.ReadMsr(0x1B1, out ulong thermal))
                            temperature = CpuSample.Decode(target, thermal);
                        if (!temperature.HasValue) { reader.Close(); reader = null; }
                    }
                    readings.SetValue(CpuSample.ValueName, CpuSample.Pack(DateTimeOffset.UtcNow.ToUnixTimeSeconds(), temperature), RegistryValueKind.QWord);
                    await Task.Delay(TimeSpan.FromSeconds(temperature.HasValue ? 2 : 5), stop);
                }
            }
            catch (OperationCanceledException) when (stop.IsCancellationRequested) { }
            finally
            {
                reader?.Close();
                readings.DeleteValue(CpuSample.ValueName, false);
            }
        }
    }

    protected override void OnStop()
    {
        _stop?.Cancel();
        try { Task.WaitAll([.. new[] { _poll, _frames }.Where(t => t != null).Cast<Task>()], TimeSpan.FromSeconds(10)); }
        catch (AggregateException) { }
        _frameService?.Dispose();
        _stop?.Dispose();
    }
}
