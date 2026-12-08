using System.Text.Json.Nodes;
using EmberDeck.Services;

namespace EmberDeck.Tests;

public sealed class UiScaleTests
{
    [Theory]
    [InlineData("""{"settings":{"uiScale":1.5}}""", 1.5)]
    [InlineData("""{"settings":{"uiScale":1}}""", 1)]
    [InlineData("""{"settings":{"uiScale":9}}""", 2)]
    [InlineData("""{"settings":{"uiScale":0.2}}""", 1)]
    [InlineData("""{"settings":{"uiScale":"groß"}}""", 1)]
    [InlineData("""{"settings":{}}""", 1)]
    [InlineData("""{}""", 1)]
    public void ProfileScaleIsReadAndClamped(string json, double expected) =>
        Assert.Equal(expected, ProfileStore.UiScale(JsonNode.Parse(json)));

    [Fact]
    public void MissingProfileUsesWindowsScaling() => Assert.Equal(1, ProfileStore.UiScale(null));
}
