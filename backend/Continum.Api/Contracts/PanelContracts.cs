using System.ComponentModel.DataAnnotations;
using Continum.Api.Models;
using Continum.Api.Services;

namespace Continum.Api.Contracts;

// ---------- Client panel ----------

public record ClientAppointmentDto(
    int Id,
    string TherapistName,
    string TherapistSlug,
    string TherapistTitle,
    string TherapistAccent,
    string? TherapistPhotoUrl,
    string StartsAt,
    int DurationMinutes,
    SessionType SessionType,
    AppointmentStatus Status,
    string? Note,
    bool CanCancel,
    bool CanJoinVideo)
{
    public static ClientAppointmentDto From(Appointment a, DateTime localNow, VideoOptions video) => new(
        a.Id, a.Therapist?.FullName ?? a.ClientName, a.Therapist?.Slug ?? string.Empty, a.Therapist?.Title ?? string.Empty,
        a.Therapist?.Accent ?? "teal", a.Therapist?.PhotoUrl, a.StartsAt.ToString("yyyy-MM-ddTHH:mm"), a.DurationMinutes,
        a.SessionType, a.Status, a.Note, a.Status != AppointmentStatus.Cancelled && a.StartsAt > localNow,
        VideoRules.ShowJoinButton(a, localNow, video));
}

public record JournalEntryDto(int Id, string? Title, string Content, int? Mood, DateTime CreatedAt, DateTime UpdatedAt)
{
    public static JournalEntryDto From(JournalEntry e) => new(e.Id, e.Title, e.Content, e.Mood, e.CreatedAt, e.UpdatedAt);
}

public class SaveJournalEntryRequest
{
    [StringLength(150, ErrorMessage = "عنوان حداکثر ۱۵۰ کاراکتر است.")]
    public string? Title { get; set; }

    [Required(ErrorMessage = "متن یادداشت را بنویسید.")]
    [StringLength(20_000, ErrorMessage = "متن یادداشت حداکثر ۲۰٬۰۰۰ کاراکتر است.")]
    public string Content { get; set; } = string.Empty;

    [Range(1, 5, ErrorMessage = "حال‌وهوا باید بین ۱ تا ۵ باشد.")]
    public int? Mood { get; set; }
}

// ---------- Therapist panel ----------

public record TherapistAppointmentDto(
    int Id,
    string StartsAt,
    int DurationMinutes,
    SessionType SessionType,
    AppointmentStatus Status,
    int? ClientId,
    string ClientName,
    string ClientPhone,
    string? Note,
    bool CanJoinVideo,
    // Clinic-local time the client first entered the video room, when known.
    string? ClientJoinedAt,
    // Transcript status when the session was transcribed.
    TranscriptStatus? TranscriptStatus)
{
    public static TherapistAppointmentDto From(
        Appointment a, DateTime localNow, VideoOptions video, string? clientJoinedAt = null, TranscriptStatus? transcript = null) => new(
        a.Id, a.StartsAt.ToString("yyyy-MM-ddTHH:mm"), a.DurationMinutes, a.SessionType, a.Status,
        a.ClientId, a.ClientName, a.ClientPhone, a.Note, VideoRules.ShowJoinButton(a, localNow, video), clientJoinedAt, transcript);
}

public record TranscriptLineDto(string Role, string Time, int OffsetSeconds, string Text);

public record SessionTranscriptDto(
    int AppointmentId,
    string ClientName,
    string StartsAt,
    TranscriptStatus Status,
    string? Error,
    IReadOnlyList<TranscriptLineDto> Lines);

public record TherapistSelfDto(int Id, string FullName, string Slug, string Title, string Accent, string? PhotoUrl, int SessionMinutes, bool IsActive,
    TherapistApproval Approval, string? RejectionReason)
{
    public static TherapistSelfDto From(Therapist t) =>
        new(t.Id, t.FullName, t.Slug, t.Title, t.Accent, t.PhotoUrl, t.SessionMinutes, t.IsActive, t.Approval, t.RejectionReason);
}

public record TherapistDashboardDto(
    TherapistSelfDto Profile,
    int TodayCount,
    int PendingCount,
    int WeekCount,
    int ClientCount,
    IReadOnlyList<TherapistAppointmentDto> Today,
    IReadOnlyList<TherapistAppointmentDto> Pending,
    IReadOnlyList<TherapistAppointmentDto> Upcoming);

public record TherapistClientDto(
    int Id,
    string FullName,
    string Phone,
    int SessionCount,
    string? LastSessionAt,
    string? NextSessionAt,
    DateTime MemberSince);

public record TherapistNoteDto(int Id, string Content, DateTime CreatedAt)
{
    public static TherapistNoteDto From(TherapistNote n) => new(n.Id, n.Content, n.CreatedAt);
}

public record TherapistClientDetailDto(
    TherapistClientDto Client,
    IReadOnlyList<TherapistAppointmentDto> Appointments,
    IReadOnlyList<TherapistNoteDto> Notes);

public class CreateTherapistNoteRequest
{
    [Required(ErrorMessage = "متن یادداشت را بنویسید.")]
    [StringLength(4_000, ErrorMessage = "یادداشت حداکثر ۴٬۰۰۰ کاراکتر است.")]
    public string Content { get; set; } = string.Empty;
}
