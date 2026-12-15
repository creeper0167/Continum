using System.ComponentModel.DataAnnotations;
using Continum.Api.Models;

namespace Continum.Api.Contracts;

public record WorkingHoursDto(DayOfWeek Day, string Start, string End)
{
    public static WorkingHoursDto From(WorkingHours h) => new(h.Day, h.Start.ToString("HH:mm"), h.End.ToString("HH:mm"));
}

public record TherapistCardDto(
    int Id,
    string FullName,
    string Slug,
    string Title,
    string ShortBio,
    string? PhotoUrl,
    IReadOnlyList<string> Specialties,
    int YearsOfExperience,
    int SessionMinutes,
    int? SessionFee,
    bool OffersOnline,
    bool OffersInPerson,
    string Accent)
{
    public static TherapistCardDto From(Therapist t) => new(
        t.Id, t.FullName, t.Slug, t.Title, t.ShortBio, t.PhotoUrl, t.Specialties, t.YearsOfExperience,
        t.SessionMinutes, t.SessionFee, t.OffersOnline, t.OffersInPerson, t.Accent);
}

public record TherapistDetailDto(
    int Id,
    string FullName,
    string Slug,
    string Title,
    string ShortBio,
    string Bio,
    string? PhotoUrl,
    IReadOnlyList<string> Specialties,
    int YearsOfExperience,
    int SessionMinutes,
    int? SessionFee,
    bool OffersOnline,
    bool OffersInPerson,
    string Accent,
    IReadOnlyList<WorkingHoursDto> Schedule,
    IReadOnlyList<string> Approaches,
    IReadOnlyList<string> Languages,
    IReadOnlyList<string> Education,
    string License)
{
    public static TherapistDetailDto From(Therapist t) => new(
        t.Id, t.FullName, t.Slug, t.Title, t.ShortBio, t.Bio, t.PhotoUrl, t.Specialties, t.YearsOfExperience,
        t.SessionMinutes, t.SessionFee, t.OffersOnline, t.OffersInPerson, t.Accent,
        t.Schedule.OrderBy(h => h.Day).ThenBy(h => h.Start).Select(WorkingHoursDto.From).ToList(),
        t.Approaches, t.Languages, t.Education, t.License);
}

public record AdminTherapistDto(
    int Id,
    string FullName,
    string Slug,
    string Title,
    string ShortBio,
    string Bio,
    string? PhotoUrl,
    IReadOnlyList<string> Specialties,
    int YearsOfExperience,
    int SessionMinutes,
    int? SessionFee,
    bool OffersOnline,
    bool OffersInPerson,
    string Accent,
    bool IsActive,
    int DisplayOrder,
    IReadOnlyList<WorkingHoursDto> Schedule,
    string? LoginPhone,
    bool HasPassword,
    DateTime UpdatedAt,
    IReadOnlyList<string> Approaches,
    IReadOnlyList<string> Languages,
    IReadOnlyList<string> Education,
    string License,
    TherapistApproval Approval,
    string? RejectionReason,
    DateTime CreatedAt)
{
    public static AdminTherapistDto From(Therapist t) => new(
        t.Id, t.FullName, t.Slug, t.Title, t.ShortBio, t.Bio, t.PhotoUrl, t.Specialties, t.YearsOfExperience,
        t.SessionMinutes, t.SessionFee, t.OffersOnline, t.OffersInPerson, t.Accent, t.IsActive, t.DisplayOrder,
        t.Schedule.OrderBy(h => h.Day).ThenBy(h => h.Start).Select(WorkingHoursDto.From).ToList(),
        t.LoginPhone, t.PasswordHash is not null, t.UpdatedAt,
        t.Approaches, t.Languages, t.Education, t.License, t.Approval, t.RejectionReason, t.CreatedAt);
}

/// <summary>The parts of a profile a therapist edits in their own panel; the admin can edit them too.</summary>
public class TherapistProfileRequest
{
    [StringLength(300, ErrorMessage = "معرفی کوتاه حداکثر ۳۰۰ کاراکتر است.")]
    public string? ShortBio { get; set; }

    [StringLength(10_000, ErrorMessage = "معرفی کامل حداکثر ۱۰هزار کاراکتر است.")]
    public string? Bio { get; set; }

    [StringLength(500)]
    public string? PhotoUrl { get; set; }

    public List<string>? Specialties { get; set; }

    public List<string>? Approaches { get; set; }

    public List<string>? Languages { get; set; }

    public List<string>? Education { get; set; }

    [Range(0, 60, ErrorMessage = "سابقه کار باید بین ۰ تا ۶۰ سال باشد.")]
    public int YearsOfExperience { get; set; }

    [Range(15, 180, ErrorMessage = "مدت جلسه باید بین ۱۵ تا ۱۸۰ دقیقه باشد.")]
    public int SessionMinutes { get; set; } = 60;

    [Range(0, 100_000_000, ErrorMessage = "هزینه جلسه معتبر نیست.")]
    public int? SessionFee { get; set; }

    public bool OffersOnline { get; set; } = true;

    public bool OffersInPerson { get; set; }

    public string? Accent { get; set; }

    public List<WorkingHoursDto>? Schedule { get; set; }
}

/// <summary>The admin's form: the profile plus identity, visibility and panel access.</summary>
public class SaveTherapistRequest : TherapistProfileRequest
{
    [Required(ErrorMessage = "نام درمانگر الزامی است.")]
    [StringLength(100, MinimumLength = 3, ErrorMessage = "نام باید بین ۳ تا ۱۰۰ کاراکتر باشد.")]
    public string FullName { get; set; } = string.Empty;

    [StringLength(100)]
    public string? Slug { get; set; }

    [Required(ErrorMessage = "عنوان تخصصی الزامی است.")]
    [StringLength(100)]
    public string Title { get; set; } = string.Empty;

    [StringLength(200, ErrorMessage = "شماره پروانه حداکثر ۲۰۰ کاراکتر است.")]
    public string? License { get; set; }

    public bool IsActive { get; set; } = true;

    public int DisplayOrder { get; set; }

    /// <summary>Mobile number for the therapist panel. Empty removes panel access.</summary>
    public string? LoginPhone { get; set; }

    /// <summary>Sets a new panel password; leave empty to keep the current one.</summary>
    [StringLength(100, MinimumLength = 8, ErrorMessage = "رمز عبور باید حداقل ۸ کاراکتر باشد.")]
    public string? NewPassword { get; set; }
}

public class RejectTherapistRequest
{
    [Required(ErrorMessage = "دلیل رد درخواست را بنویسید.")]
    [StringLength(500, ErrorMessage = "دلیل حداکثر ۵۰۰ کاراکتر است.")]
    public string Reason { get; set; } = string.Empty;
}

public record AvailabilityDayDto(string Date, DayOfWeek DayOfWeek, IReadOnlyList<SlotDto> Slots);

public record SlotDto(string Time, bool Available);
