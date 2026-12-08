using System.Net;
using System.Net.NetworkInformation;

namespace EmberDeck.Services;

/// <summary>
/// Throughput of the active network adapter (bytes since the last read) and latency to the
/// router and to the internet (1.1.1.1). Pings run in the background every 5 seconds.
/// </summary>
public sealed class NetworkService
{
    private long _received, _sent;
    private DateTimeOffset _at;
    private string _adapterId = "";
    private double? _pingRouter, _pingInternet;
    private int _lossInternet;
    private readonly Queue<bool> _recent = new();
    private DateTimeOffset _pinged;
    private bool _pinging;

    public object Read()
    {
        var adapter = NetworkInterface.GetAllNetworkInterfaces()
            .Where(n => n.OperationalStatus == OperationalStatus.Up && n.NetworkInterfaceType is not (NetworkInterfaceType.Loopback or NetworkInterfaceType.Tunnel))
            .Select(n => (n, props: n.GetIPProperties()))
            .Where(x => x.props.GatewayAddresses.Any(g => g.Address.AddressFamily == System.Net.Sockets.AddressFamily.InterNetwork && !g.Address.Equals(IPAddress.Any)))
            .OrderByDescending(x => x.n.Speed).FirstOrDefault();
        if (adapter.n == null) return new { connected = false };
        var stats = adapter.n.GetIPStatistics();
        var now = DateTimeOffset.UtcNow;
        double? down = null, up = null;
        if (adapter.n.Id == _adapterId && _at != default)
        {
            var seconds = (now - _at).TotalSeconds;
            if (seconds > 0.2) { down = Math.Max(0, (stats.BytesReceived - _received) / seconds); up = Math.Max(0, (stats.BytesSent - _sent) / seconds); }
        }
        _adapterId = adapter.n.Id; _received = stats.BytesReceived; _sent = stats.BytesSent; _at = now;
        var gateway = adapter.props.GatewayAddresses.First(g => g.Address.AddressFamily == System.Net.Sockets.AddressFamily.InterNetwork).Address;
        if (!_pinging && now - _pinged > TimeSpan.FromSeconds(5)) { _pinging = true; _pinged = now; _ = PingAsync(gateway); }
        return new
        {
            connected = true, name = adapter.n.Name, wireless = adapter.n.NetworkInterfaceType == NetworkInterfaceType.Wireless80211,
            linkMbps = adapter.n.Speed > 0 ? adapter.n.Speed / 1_000_000 : (long?)null,
            downBytes = down, upBytes = up, pingRouter = _pingRouter, pingInternet = _pingInternet,
            lossPercent = _recent.Count == 0 ? (int?)null : _lossInternet * 100 / _recent.Count,
        };
    }

    private async Task PingAsync(IPAddress gateway)
    {
        try
        {
            using var ping = new Ping();
            var router = await ping.SendPingAsync(gateway, 1000);
            _pingRouter = router.Status == IPStatus.Success ? router.RoundtripTime : null;
            var internet = await ping.SendPingAsync(IPAddress.Parse("1.1.1.1"), 1500);
            var ok = internet.Status == IPStatus.Success;
            _pingInternet = ok ? internet.RoundtripTime : null;
            _recent.Enqueue(ok); if (!ok) _lossInternet++;
            while (_recent.Count > 20) { if (!_recent.Dequeue()) _lossInternet--; }
        }
        catch (Exception ex) when (ex is PingException or InvalidOperationException) { _pingRouter = null; _pingInternet = null; }
        finally { _pinging = false; }
    }
}
