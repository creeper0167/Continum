using System.Globalization;
using System.Net.Http.Headers;
using System.Net.Http.Json;
using System.Text.Json.Serialization;
using Continum.Api.Data;
using Continum.Api.Models;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Options;

namespace Continum.Api.Services;

public class TranscriptionOptions
{
    public const string SectionName = "Transcription";

    /// <summary>Record and transcribe sessions of clients who agreed to it.</summary>
    public bool Enabled { get; set; }

    /// <summary>OpenAI-compatible speech-to-text API, e.g. http://whisper:8000/v1 (self-hosted faster-whisper).</summary>
    public string BaseUrl { get; set; } = "http://localhost:8000/v1";

    /// <summary>Optional; self-hosted servers usually don't need one.</summary>
    public string? ApiKey { get; set; }

    public string Model { get; set; } = "Systran/faster-whisper-large-v3";

    /// <summary>ISO-639-1 language of the sessions; telling Whisper avoids misdetection on short chunks.</summary>
    public string Language { get; set; } = "fa";

    /// <summary>The recorder service that joins rooms as a hidden participant.</summary>
    public string RecorderUrl { get; set; } = "http://localhost:8090";

    /// <summary>Shared secret between the API and the recorder (both directions).</summary>
    public string RecorderKey { get; set; } = string.Empty;

    /// <summary>LiveKit URL the recorder connects to (inside the server network).</summary>
    public string RecorderLiveKitUrl { get; set; } = "ws://localhost:7880";

    /// <summary>Folder for uploaded audio chunks until they are transcribed.</summary>
    public string StoragePath { get; set; } = "recordings";

    /// <summary>Keep audio files after transcription (off: audio is deleted once the text is saved).</summary>
    public bool KeepAudio { get; set; }

    /// <summary>Attempts per audio chunk; retries wait 1, 2, 4, 8… minutes, so a Whisper outage of ~30 minutes is survived.</summary>
    public int MaxAttempts { get; set; } = 6;

    public bool IsConfigured => Enabled && !string.IsNullOrWhiteSpace(RecorderKey);
}

/// <summary>Calls an OpenAI-compatible /audio/transcriptions endpoint and returns timed segments.</summary>
public class WhisperClient(HttpClient http, IOptions<TranscriptionOptions> options)
{
    private readonly TranscriptionOptions _options = options.Value;

    public record Segment(double Start, double End, string Text);

    public async Task<IReadOnlyList<Segment>> TranscribeAsync(string filePath, CancellationToken ct)
    {
        await using var file = File.OpenRead(filePath);
        using var form = new MultipartFormDataContent();
        var audio = new StreamContent(file);
        audio.Headers.ContentType = new MediaTypeHeaderValue("audio/wav");
        form.Add(audio, "file", Path.GetFileName(filePath));
        form.Add(new StringContent(_options.Model), "model");
        form.Add(new StringContent(_options.Language), "language");
        form.Add(new StringContent("verbose_json"), "response_format");
        form.Add(new StringContent("0"), "temperature");
        // faster-whisper servers skip silence with voice activity detection; other servers ignore the field.
        form.Add(new StringContent("true"), "vad_filter");

        using var request = new HttpRequestMessage(HttpMethod.Post, $"{_options.BaseUrl.TrimEnd('/')}/audio/transcriptions") { Content = form };
        if (!string.IsNullOrWhiteSpace(_options.ApiKey))
            request.Headers.Authorization = new AuthenticationHeaderValue("Bearer", _options.ApiKey);

        using var response = await http.SendAsync(request, ct);
        if (!response.IsSuccessStatusCode)
        {
            var body = await response.Content.ReadAsStringAsync(ct);
            throw new HttpRequestException($"Speech-to-text returned {(int)response.StatusCode}: {body[..Math.Min(body.Length, 300)]}");
        }

        var result = await response.Content.ReadFromJsonAsync<VerboseResult>(ct)
                     ?? throw new HttpRequestException("Speech-to-text returned an empty response.");
        return (result.Segments ?? [])
            // Whisper tends to invent text for silence; drop segments it marks as probably not speech.
            .Where(s => !(s.NoSpeechProb > 0.6 && s.AvgLogprob < -1.0))
            .Select(s => new Segment(s.Start, s.End, s.Text.Trim()))
            .Where(s => s.Text.Length > 0)
            .ToList();
    }

    private sealed class VerboseResult
    {
        [JsonPropertyName("segments")] public List<VerboseSegment>? Segments { get; set; }
    }

    private sealed class VerboseSegment
    {
        [JsonPropertyName("start")] public double Start { get; set; }
        [JsonPropertyName("end")] public double End { get; set; }
        [JsonPropertyName("text")] public string Text { get; set; } = string.Empty;
        [JsonPropertyName("no_speech_prob")] public double NoSpeechProb { get; set; }
        [JsonPropertyName("avg_logprob")] public double AvgLogprob { get; set; }
    }
}

/// <summary>Asks the recorder service to join a session room as a hidden participant.</summary>
public class RecorderClient(HttpClient http, IOptions<TranscriptionOptions> options, LiveKitTokens tokens, ILogger<RecorderClient> logger)
{
    private readonly TranscriptionOptions _options = options.Value;

    public async Task<bool> StartAsync(int appointmentId, DateTime tokenExpiresUtc, CancellationToken ct)
    {
        var room = VideoRules.RoomName(appointmentId);
        var body = new
        {
            appointmentId,
            room,
            url = _options.RecorderLiveKitUrl,
            token = tokens.CreateRecorderToken(room, tokenExpiresUtc),
        };

        using var request = new HttpRequestMessage(HttpMethod.Post, $"{_options.RecorderUrl.TrimEnd('/')}/record")
        {
            Content = JsonContent.Create(body),
        };
        request.Headers.Add("X-Recorder-Key", _options.RecorderKey);

        try
        {
            using var response = await http.SendAsync(request, ct);
            if (response.IsSuccessStatusCode) return true;
            logger.LogWarning("Recorder refused room {Room}: {Status}", room, (int)response.StatusCode);
        }
        catch (Exception e) when (e is HttpRequestException or TaskCanceledException)
        {
            logger.LogWarning(e, "Recorder service unreachable for room {Room}.", room);
        }
        return false;
    }
}

/// <summary>
/// Transcribes uploaded audio chunks one at a time and turns finished sessions into ready transcripts.
/// Each chunk belongs to one speaker, so speakers never need to be told apart by voice.
/// </summary>
public class TranscriptionWorker(IServiceScopeFactory scopes, IOptions<TranscriptionOptions> options, ILogger<TranscriptionWorker> logger)
    : BackgroundService
{
    private readonly TranscriptionOptions _options = options.Value;

    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        if (!_options.Enabled) return;

        while (!stoppingToken.IsCancellationRequested)
        {
            var worked = false;
            try
            {
                worked = await TranscribeNextAsync(stoppingToken);
                await FinalizeTranscriptsAsync(stoppingToken);
            }
            catch (Exception e) when (e is not OperationCanceledException)
            {
                logger.LogError(e, "Transcription loop failed.");
            }

            if (!worked) await Task.Delay(TimeSpan.FromSeconds(5), stoppingToken);
        }
    }

    private async Task<bool> TranscribeNextAsync(CancellationToken ct)
    {
        using var scope = scopes.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
        var whisper = scope.ServiceProvider.GetRequiredService<WhisperClient>();

        var now = DateTime.UtcNow;
        var recording = await db.SessionRecordings
            .Where(r => r.Status == RecordingStatus.Pending && (r.NextAttemptAt == null || r.NextAttemptAt <= now))
            .OrderBy(r => r.CreatedAt)
            .FirstOrDefaultAsync(ct);
        if (recording is null) return false;

        recording.Attempts++;
        try
        {
            if (recording.FilePath is null || !File.Exists(recording.FilePath))
                throw new FileNotFoundException("Audio file is missing.", recording.FilePath);

            var segments = await whisper.TranscribeAsync(recording.FilePath, ct);
            db.TranscriptSegments.AddRange(segments.Select(s => new TranscriptSegment
            {
                AppointmentId = recording.AppointmentId,
                Role = recording.Role,
                StartsAt = recording.StartedAt.AddSeconds(s.Start),
                EndsAt = recording.StartedAt.AddSeconds(s.End),
                Text = s.Text.Length > 4000 ? s.Text[..4000] : s.Text,
            }));
            recording.Status = RecordingStatus.Transcribed;
            recording.Error = null;
            recording.NextAttemptAt = null;
            DeleteAudio(recording);
            logger.LogInformation("Transcribed {Role} chunk of appointment {Id}: {Count} segments.",
                recording.Role, recording.AppointmentId, segments.Count);
        }
        catch (Exception e) when (e is not OperationCanceledException)
        {
            recording.Error = e.Message.Length > 1000 ? e.Message[..1000] : e.Message;
            if (recording.Attempts >= _options.MaxAttempts)
            {
                recording.Status = RecordingStatus.Failed;
                DeleteAudio(recording);
            }
            else
            {
                recording.NextAttemptAt = DateTime.UtcNow.AddMinutes(Math.Pow(2, recording.Attempts - 1));
            }
            logger.LogWarning(e, "Transcribing recording {Id} failed (attempt {Attempt}).", recording.Id, recording.Attempts);
        }

        await db.SaveChangesAsync(ct);
        return true;
    }

    /// <summary>Marks transcripts ready once their call has ended and every chunk is done.</summary>
    private async Task FinalizeTranscriptsAsync(CancellationToken ct)
    {
        using var scope = scopes.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();

        // If the recorder never reported the end (e.g. it crashed), stop waiting after six hours.
        var stale = DateTime.UtcNow.AddHours(-6);
        await db.SessionTranscripts
            .Where(t => t.Status == TranscriptStatus.Recording && t.StartedAt < stale)
            .ExecuteUpdateAsync(u => u.SetProperty(t => t.Status, TranscriptStatus.Processing), ct);

        var processing = await db.SessionTranscripts.Where(t => t.Status == TranscriptStatus.Processing).ToListAsync(ct);
        foreach (var transcript in processing)
        {
            var recordings = await db.SessionRecordings.Where(r => r.AppointmentId == transcript.AppointmentId)
                .Select(r => r.Status).ToListAsync(ct);
            if (recordings.Contains(RecordingStatus.Pending)) continue;

            var failed = recordings.Count(s => s == RecordingStatus.Failed);
            var hasText = await db.TranscriptSegments.AnyAsync(s => s.AppointmentId == transcript.AppointmentId, ct);
            transcript.CompletedAt = DateTime.UtcNow;
            if (failed > 0 && !hasText)
            {
                transcript.Status = TranscriptStatus.Failed;
                transcript.Error = "تبدیل صدا به متن ناموفق بود.";
            }
            else
            {
                transcript.Status = TranscriptStatus.Ready;
                transcript.Error = failed > 0
                    ? $"{TextHelpers.ToPersianDigits(failed.ToString(CultureInfo.InvariantCulture))} بخش از صدا به متن تبدیل نشد."
                    : recordings.Count == 0 ? "صدایی ضبط نشد." : null;
            }
        }

        if (processing.Count > 0) await db.SaveChangesAsync(ct);
    }

    private void DeleteAudio(SessionRecording recording)
    {
        if (_options.KeepAudio || recording.FilePath is null) return;
        try
        {
            File.Delete(recording.FilePath);
            recording.FilePath = null;
        }
        catch (IOException e)
        {
            logger.LogWarning(e, "Could not delete audio {Path}.", recording.FilePath);
        }
    }
}

/// <summary>Starts the recorder when a consenting client enters a session room.</summary>
public class SessionRecordingTrigger(
    AppDbContext db, RecorderClient recorder, BookingService booking, IOptions<TranscriptionOptions> options, IOptions<VideoOptions> video)
{
    public async Task OnClientJoinedAsync(int appointmentId, CancellationToken ct)
    {
        if (!options.Value.IsConfigured) return;

        var appointment = await db.Appointments.AsNoTracking().Include(a => a.Client)
            .SingleOrDefaultAsync(a => a.Id == appointmentId, ct);
        if (appointment?.Client is not { TranscriptionConsent: true }) return;

        var transcript = await db.SessionTranscripts.SingleOrDefaultAsync(t => t.AppointmentId == appointmentId, ct);
        if (transcript is null)
        {
            transcript = new SessionTranscript { AppointmentId = appointmentId, StartedAt = DateTime.UtcNow };
            db.SessionTranscripts.Add(transcript);
        }
        // A rejoin after the call "ended" continues the same transcript.
        transcript.Status = TranscriptStatus.Recording;
        transcript.Error = null;
        await db.SaveChangesAsync(ct);

        var (_, closes) = VideoRules.Window(appointment, video.Value);
        var expiresUtc = DateTime.UtcNow.AddSeconds(Math.Max((closes - booking.LocalNow).TotalSeconds, 600));
        if (!await recorder.StartAsync(appointmentId, expiresUtc, ct))
        {
            transcript.Status = TranscriptStatus.Failed;
            transcript.Error = "سرویس ضبط در دسترس نبود؛ این جلسه ضبط نشد.";
            await db.SaveChangesAsync(ct);
        }
    }
}
