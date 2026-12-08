// WasapiLoopbackCapture is marked obsolete in NAudio 3 in favour of a builder API; it still works and is used on purpose.
#pragma warning disable CS0618
using NAudio.Dsp;
using NAudio.Wave;

namespace EmberDeck.Services;

/// <summary>
/// Frequency bands of what the PC is playing right now, for the audio visualizers (media page, audio
/// island). Reads the default output through the Windows loopback (nothing is recorded or stored),
/// only while the dashboard asks for it: every request renews a 10-second lease, after that the
/// capture stops by itself. 24 log-spaced bands from 40 Hz to 16 kHz, 0..1, about 20 times a second.
/// </summary>
public sealed class AudioSpectrum : IDisposable
{
    public const int BandCount = 24;
    private const int Size = 2048, Log2Size = 11;
    private readonly Lock _gate = new();
    private readonly float[] _ring = new float[Size];
    private int _write;
    private WasapiLoopbackCapture? _capture;
    private DateTimeOffset _leaseUntil, _lastEmit;
    private int _sampleRate = 48000;
    public event Action<float[]>? Bands;

    /// <summary>Starts the capture (if needed) or stops it; a start renews the lease.</summary>
    public void Request(bool enabled)
    {
        lock (_gate)
        {
            if (!enabled) { StopLocked(); return; }
            _leaseUntil = DateTimeOffset.UtcNow.AddSeconds(10);
            if (_capture != null) return;
            try
            {
                // System-wide loopback of the default output.
                var capture = new WasapiLoopbackCapture();
                _sampleRate = capture.WaveFormat.SampleRate;
                capture.DataAvailable += OnData;
                capture.RecordingStopped += (_, e) => { if (e.Exception != null) Log.Error("audio-spectrum", e.Exception); lock (_gate) if (_capture == capture) { _capture.Dispose(); _capture = null; } };
                capture.StartRecording();
                _capture = capture;
            }
            catch (Exception ex) when (ex is System.Runtime.InteropServices.COMException or InvalidOperationException or ArgumentException) { Log.Error("audio-spectrum", ex); }
        }
    }

    private void OnData(object? sender, WaveInEventArgs e)
    {
        float[]? bands = null;
        lock (_gate)
        {
            if (_capture == null || sender != _capture) return;
            // Lease over: stop from another thread (disposing the capture on its own thread would wait for itself).
            if (DateTimeOffset.UtcNow > _leaseUntil) { var expired = _capture; ThreadPool.QueueUserWorkItem(_ => { lock (_gate) if (_capture == expired) StopLocked(); }); return; }
            var format = _capture.WaveFormat;
            if (format.Encoding != WaveFormatEncoding.IeeeFloat || format.BitsPerSample != 32) return;
            var channels = format.Channels;
            var frames = e.BytesRecorded / 4 / channels;
            for (var f = 0; f < frames; f++)
            {
                float sum = 0;
                for (var c = 0; c < channels; c++) sum += BitConverter.ToSingle(e.Buffer, (f * channels + c) * 4);
                _ring[_write] = sum / channels; _write = (_write + 1) % Size;
            }
            var now = DateTimeOffset.UtcNow;
            if (now - _lastEmit < TimeSpan.FromMilliseconds(48)) return;
            _lastEmit = now;
            bands = Analyse();
        }
        Bands?.Invoke(bands);
    }

    /// <summary>Hann-windowed FFT of the newest samples, summed into log-spaced bands, scaled -70..-12 dB to 0..1.</summary>
    private float[] Analyse()
    {
        var data = new Complex[Size];
        for (var i = 0; i < Size; i++)
        {
            var window = (float)(0.5 - 0.5 * Math.Cos(2 * Math.PI * i / (Size - 1)));
            data[i].X = _ring[(_write + i) % Size] * window; data[i].Y = 0;
        }
        FastFourierTransform.FFT(true, Log2Size, data);
        var bands = new float[BandCount];
        double low = 40, high = Math.Min(16000, _sampleRate / 2.0), ratio = Math.Pow(high / low, 1.0 / BandCount);
        for (var b = 0; b < BandCount; b++)
        {
            double from = low * Math.Pow(ratio, b), to = from * ratio;
            int first = Math.Max(1, (int)(from * Size / _sampleRate)), last = Math.Max(first, Math.Min(Size / 2 - 1, (int)(to * Size / _sampleRate)));
            double peak = 0;
            for (var i = first; i <= last; i++) peak = Math.Max(peak, Math.Sqrt(data[i].X * data[i].X + data[i].Y * data[i].Y));
            var db = 20 * Math.Log10(peak + 1e-9);
            bands[b] = (float)Math.Clamp((db + 70) / 58, 0, 1);
        }
        return bands;
    }

    private void StopLocked()
    {
        var capture = _capture; _capture = null;
        if (capture == null) return;
        capture.DataAvailable -= OnData;
        try { capture.StopRecording(); } catch (InvalidOperationException) { }
        capture.Dispose();
    }

    public void Dispose() { lock (_gate) StopLocked(); }
}
