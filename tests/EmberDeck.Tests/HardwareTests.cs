using System.Text.Json.Nodes;
using EmberDeck.Services;

namespace EmberDeck.Tests;

public sealed class HardwareTests : IDisposable
{
    private readonly string _directory = Path.Combine(Path.GetTempPath(), "EmberDeck.HardwareTests." + Guid.NewGuid().ToString("N"));
    [Fact]
    public void IntelThermalDecodeRequiresAValidReadingAndARealTarget()
    {
        Assert.Equal(55, CpuSample.Decode(100UL << 16, (1UL << 31) | (45UL << 16)));
        Assert.Null(CpuSample.Decode(0, 0));
        Assert.Null(CpuSample.Decode(100UL << 16, 45UL << 16));
        Assert.Null(CpuSample.Decode(50UL << 16, (1UL << 31) | (127UL << 16)));
    }
    [Theory]
    [InlineData(-20)]
    [InlineData(0)]
    [InlineData(55)]
    [InlineData(125)]
    public void ServiceReadingExpiresAndHandlesRealZero(int temperature)
    {
        long sample = CpuSample.Pack(1000, temperature);
        Assert.Equal(temperature, CpuSample.Read(sample, 1009));
        Assert.Null(CpuSample.Read(sample, 1010));
        Assert.Null(CpuSample.Read(sample, 999));
        Assert.Null(CpuSample.Read(CpuSample.Pack(1000, null), 1000));
    }
    [Fact]
    public void HiddenPageThresholdsAreEvaluatedAndOnlyWarnAgainAfterRecovery()
    {
        var notifications = new NotificationCenter(_directory);
        var profile = JsonNode.Parse("""{"layouts":{"gaming":[{"widgets":[{"kind":"sensors","config":{"sensorIds":["cpu"],"warning":70}}]}]}}""");
        SensorReading[] readings = [new("cpu", "CPU", "CPU", "Temperature", "°C", 80)];
        notifications.CheckSensors(readings, profile); notifications.CheckSensors(readings, profile);
        Assert.Single(notifications.Read());
        notifications.CheckSensors([readings[0] with { Value = 50 }], profile);
        notifications.CheckSensors(readings, profile);
        Assert.Equal(2, notifications.Read().Length);
    }
    [Fact]
    public void MissingValuesAndMalformedThresholdsDoNotGenerateWarnings()
    {
        var notifications = new NotificationCenter(_directory);
        var profile = JsonNode.Parse("""{"layouts":{"standard":[{"widgets":[{"kind":"sensors","config":{"warning":"invalid"}},{"kind":"sensors","config":{"warning":50,"sensorIds":["cpu"]}}]}]}}""");
        notifications.CheckSensors([new("cpu", "CPU", "CPU", "Temperature", "°C", null)], profile);
        Assert.Empty(notifications.Read());
    }
    [Fact]
    public void NotificationDeletionPersistsWithoutRemovingNewEvents()
    {
        var notifications = new NotificationCenter(_directory);
        notifications.Add("one", "Test", "Eins", "Text");
        notifications.Add("two", "Test", "Zwei", "Text");
        notifications.Delete("one");
        Assert.Equal("two", Assert.Single(new NotificationCenter(_directory).Read()).Id);
        notifications.Delete(null);
        Assert.Empty(new NotificationCenter(_directory).Read());
        notifications.Add("three", "Test", "Drei", "Text");
        Assert.Equal("three", Assert.Single(notifications.Read()).Id);
    }
    [Fact]
    public void DeletedNotificationsDoNotComeBackWhenTheSameEventIsReportedAgain()
    {
        var notifications = new NotificationCenter(_directory);
        notifications.Add("codex:session:turn", "Codex", "Aufgabe beendet", "Text");
        notifications.Delete("codex:session:turn");
        notifications.Add("codex:session:turn", "Codex", "Aufgabe beendet", "Text");
        Assert.Empty(notifications.Read());
        // Also after a restart (the deleted ids are stored), and after "Alle löschen".
        var restarted = new NotificationCenter(_directory);
        restarted.Add("codex:session:turn", "Codex", "Aufgabe beendet", "Text");
        restarted.Add("other", "Test", "Neu", "Text");
        restarted.Delete(null);
        restarted.Add("other", "Test", "Neu", "Text");
        Assert.Empty(new NotificationCenter(_directory).Read());
    }
    [Theory]
    [InlineData(@"C:\Games\Example\game.exe", @"C:\Games\Example", true)]
    [InlineData(@"C:\Games\Example-other\game.exe", @"C:\Games\Example", false)]
    [InlineData(@"\\?\C:\Games\Example\hero.webp", @"C:\Games\Example", true)]
    [InlineData(@"C:\Games\Example\..\other\game.exe", @"C:\Games\Example", false)]
    public void GamePathMatchingRespectsDirectoryBoundaries(string path, string folder, bool matches) =>
        Assert.Equal(matches, GameService.IsInside(path, folder));
    [Theory]
    [InlineData("")]
    [InlineData("123 OR 1=1")]
    [InlineData("../123")]
    public void DiscordRejectsNonNumericChannelIds(string id) =>
        Assert.Throws<InvalidDataException>(() => DiscordConnection.Snowflake(JsonValue.Create(id)));
    public void Dispose() { if (Directory.Exists(_directory)) Directory.Delete(_directory, true); }
}
