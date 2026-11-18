using System.ComponentModel.DataAnnotations;
using Continum.Api.Models;

namespace Continum.Api.Contracts;

public class CreateAppointmentRequest
{
    [Required]
    public string TherapistSlug { get; set; } = string.Empty;

    /// <summary>Local start time, e.g. "2026-11-20T10:00".</summary>
    [Required(ErrorMessage = "زمان جلسه را انتخاب کنید.")]
    public string StartsAt { get; set; } = string.Empty;

    public SessionType SessionType { get; set; }

    [Required(ErrorMessage = "نام خود را وارد کنید.")]
    [StringLength(100, MinimumLength = 2, ErrorMessage = "نام باید بین ۲ تا ۱۰۰ کاراکتر باشد.")]
    public string ClientName { get; set; } = string.Empty;

    [Required(ErrorMessage = "شماره موبایل را وارد کنید.")]
    public string ClientPhone { get; set; } = string.Empty;

    [StringLength(500, ErrorMessage = "توضیحات حداکثر ۵۰۰ کاراکتر است.")]
    public string? Note { get; set; }
}

public record AppointmentCreatedDto(
    int Id,
    string TherapistName,
    string StartsAt,
    int DurationMinutes,
    SessionType SessionType,
    AppointmentStatus Status);

public record AdminAppointmentDto(
    int Id,
    int TherapistId,
    string TherapistName,
    string StartsAt,
    int DurationMinutes,
    SessionType SessionType,
    string ClientName,
    string ClientPhone,
    string? Note,
    AppointmentStatus Status,
    DateTime CreatedAt)
{
    public static AdminAppointmentDto From(Appointment a) => new(
        a.Id, a.TherapistId, a.Therapist?.FullName ?? string.Empty, a.StartsAt.ToString("yyyy-MM-ddTHH:mm"),
        a.DurationMinutes, a.SessionType, a.ClientName, a.ClientPhone, a.Note, a.Status, a.CreatedAt);
}

public class UpdateAppointmentStatusRequest
{
    public AppointmentStatus Status { get; set; }
}
