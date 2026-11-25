namespace Continum.Api.Models;

public enum RecordingStatus
{
    Pending = 0,
    Transcribed = 1,
    Failed = 2,
}

/// <summary>One audio chunk of one speaker, uploaded by the recorder service and waiting to be transcribed.</summary>
public class SessionRecording
{
    public int Id { get; set; }

    public int AppointmentId { get; set; }

    /// <summary>"client" or "therapist".</summary>
    public required string Role { get; set; }

    /// <summary>When the first sample of this chunk was captured (UTC).</summary>
    public DateTime StartedAt { get; set; }

    public double DurationSeconds { get; set; }

    /// <summary>Path of the audio file on disk; cleared once the audio is deleted.</summary>
    public string? FilePath { get; set; }

    public RecordingStatus Status { get; set; }

    public int Attempts { get; set; }

    /// <summary>After a failed attempt, the earliest time to try again (backs off while Whisper is down).</summary>
    public DateTime? NextAttemptAt { get; set; }

    public string? Error { get; set; }

    public DateTime CreatedAt { get; set; }
}

public enum TranscriptStatus
{
    /// <summary>The recorder is in the room.</summary>
    Recording = 0,
    /// <summary>The call ended; audio chunks are being transcribed.</summary>
    Processing = 1,
    Ready = 2,
    Failed = 3,
}

/// <summary>The transcript of one session. Only the session's therapist can read it.</summary>
public class SessionTranscript
{
    public int AppointmentId { get; set; }

    public TranscriptStatus Status { get; set; }

    public DateTime StartedAt { get; set; }

    public DateTime? CompletedAt { get; set; }

    public string? Error { get; set; }

    public List<TranscriptSegment> Segments { get; set; } = [];
}

/// <summary>One stretch of speech by one speaker, with absolute times (UTC).</summary>
public class TranscriptSegment
{
    public int Id { get; set; }

    public int AppointmentId { get; set; }

    public required string Role { get; set; }

    public DateTime StartsAt { get; set; }

    public DateTime EndsAt { get; set; }

    public required string Text { get; set; }
}
