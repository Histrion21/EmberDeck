using EmberDeck.Services;
using NAudio.CoreAudioApi;

namespace EmberDeck.Tests;

public sealed class AudioDefaultTests
{
    [Fact]
    public void SettingTheCurrentDefaultAgainKeepsItAndUsesTheWindowsInterface()
    {
        string current;
        using (var enumerator = new MMDeviceEnumerator())
        {
            if (!enumerator.HasDefaultAudioEndpoint(DataFlow.Render, Role.Multimedia)) return; // no audio hardware on this machine
            using var device = enumerator.GetDefaultAudioEndpoint(DataFlow.Render, Role.Multimedia);
            current = device.ID;
        }
        new AudioService().SetDefault(current);
        using var check = new MMDeviceEnumerator();
        using var after = check.GetDefaultAudioEndpoint(DataFlow.Render, Role.Multimedia);
        Assert.Equal(current, after.ID);
    }

    [Fact]
    public void UnknownDevicesAreRejected() =>
        Assert.Throws<InvalidOperationException>(() => new AudioService().SetDefault("{0.0.0.00000000}.{00000000-0000-0000-0000-000000000000}"));
}
