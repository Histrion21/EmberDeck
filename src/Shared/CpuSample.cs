namespace EmberDeck.Services;

// One atomic registry value. Zero in the low byte denotes a failed read.
internal static class CpuSample
{
    internal const string RegistryPath = @"SOFTWARE\EmberDeck.CpuSensor";
    internal const string ValueName = "Package";
    internal const string ServiceName = "EmberDeckCpuSensor";

    internal static int? Decode(ulong target, ulong thermal)
    {
        int maximum = (int)((target >> 16) & 255);
        if (maximum is < 50 or > 125 || (thermal & (1UL << 31)) == 0) return null;
        int value = maximum - (int)((thermal >> 16) & 127);
        return value is >= -20 and <= 125 ? value : null;
    }

    internal static long Pack(long seconds, int? temperature) =>
        (seconds << 8) | (byte)(temperature.HasValue ? temperature.Value + 21 : 0);

    internal static int? Read(long sample, long now)
    {
        long age = now - (sample >> 8);
        int value = (int)(sample & 255) - 21;
        return age is >= 0 and < 10 && value is >= -20 and <= 125 ? value : null;
    }
}
