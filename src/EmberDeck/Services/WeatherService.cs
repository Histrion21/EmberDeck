using System.Globalization;
using System.Net.Http;

namespace EmberDeck.Services;

public sealed class WeatherService
{
    private readonly HttpClient _http = new() { Timeout = TimeSpan.FromSeconds(15) };
    private DateTimeOffset _updated;
    private string? _key;
    private JsonNode? _cached;
    /// <param name="language">Language of the place names ("de", "en" or "fr", the interface language).</param>
    public async Task<JsonNode> SearchAsync(string name, string language = "de")
    {
        name = name.Trim();
        if (name.Length is < 2 or > 100) return new JsonArray();
        string url = "https://geocoding-api.open-meteo.com/v1/search?name=" + Uri.EscapeDataString(name) + "&count=6&language=" + (language is "en" or "fr" ? language : "de") + "&format=json";
        var data = JsonNode.Parse(await _http.GetStringAsync(url));
        return data?["results"]?.DeepClone() ?? new JsonArray();
    }
    public async Task<JsonNode> ReadAsync(JsonNode config)
    {
        var latitude = config["latitude"]?.GetValue<double>() ?? throw new InvalidDataException("Wetterstandort fehlt.");
        var longitude = config["longitude"]?.GetValue<double>() ?? throw new InvalidDataException("Wetterstandort fehlt.");
        if (!double.IsFinite(latitude) || !double.IsFinite(longitude) || latitude is < -90 or > 90 || longitude is < -180 or > 180) throw new InvalidDataException("Ungültige Wetterkoordinaten.");
        var unit = config["unit"]?.GetValue<string>() == "fahrenheit" ? "fahrenheit" : "celsius";
        var key = FormattableString.Invariant($"{latitude},{longitude},{unit}");
        if (_key == key && _cached != null && DateTimeOffset.UtcNow - _updated < TimeSpan.FromMinutes(15)) return _cached.DeepClone();
        var url = string.Create(CultureInfo.InvariantCulture, $"https://api.open-meteo.com/v1/forecast?latitude={latitude}&longitude={longitude}&current=temperature_2m,weather_code,is_day&hourly=temperature_2m,weather_code&daily=weather_code,temperature_2m_max,temperature_2m_min&temperature_unit={unit}&forecast_days=5&timezone=auto");
        var response = JsonNode.Parse(await _http.GetStringAsync(url)) ?? throw new InvalidDataException("Leere Wetterantwort.");
        _updated = DateTimeOffset.UtcNow; _key = key;
        _cached = JsonOptions.Node(new { provider = "Open-Meteo", attribution = "Wetterdaten: Open-Meteo · CC BY 4.0", updatedAt = _updated, data = response });
        return _cached.DeepClone();
    }
}
