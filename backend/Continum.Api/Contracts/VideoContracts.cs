using Continum.Api.Models;

namespace Continum.Api.Contracts;

public record VideoSessionInfoDto(
    int AppointmentId,
    AccountRole Role,
    string TherapistName,
    string TherapistAccent,
    string? TherapistPhotoUrl,
    string ClientName,
    string StartsAt,
    int DurationMinutes,
    AppointmentStatus Status,
    SessionType SessionType,
    // Seconds until the room opens (0 or less when open); relative, so browser clock skew doesn't matter.
    int OpensInSeconds,
    int ClosesInSeconds,
    // Seconds until the scheduled end of the session.
    int EndsInSeconds,
    // Why the session can't be joined at all, or null.
    string? Blocked,
    // Transcription is on and the client agreed: the session is recorded for a transcript.
    bool Transcribed);

public record VideoJoinDto(string ServerUrl, string Token, string RoomName, string Identity, string DisplayName, string OtherName, int ClosesInSeconds);
