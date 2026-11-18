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
    IReadOnlyList<WorkingHoursDto> Schedule)
{
    public static TherapistDetailDto From(Therapist t) => new(
        t.Id, t.FullName, t.Slug, t.Title, t.ShortBio, t.Bio, t.PhotoUrl, t.Specialties, t.YearsOfExperience,
        t.SessionMinutes, t.SessionFee, t.OffersOnline, t.OffersInPerson, t.Accent,
        t.Schedule.OrderBy(h => h.Day).ThenBy(h => h.Start).Select(WorkingHoursDto.From).ToList());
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
    DateTime UpdatedAt)
{
    public static AdminTherapistDto From(Therapist t) => new(
        t.Id, t.FullName, t.Slug, t.Title, t.ShortBio, t.Bio, t.PhotoUrl, t.Specialties, t.YearsOfExperience,
        t.SessionMinutes, t.SessionFee, t.OffersOnline, t.OffersInPerson, t.Accent, t.IsActive, t.DisplayOrder,
        t.Schedule.OrderBy(h => h.Day).ThenBy(h => h.Start).Select(WorkingHoursDto.From).ToList(),
        t.LoginPhone, t.PasswordHash is not null, t.UpdatedAt);
}

public class SaveTherapistRequest
{
    [Required(ErrorMessage = "نام درمانگر الزامی است.")]
    [StringLength(100, MinimumLength = 3, ErrorMessage = "نام باید بین ۳ تا ۱۰۰ کاراکتر باشد.")]
    public string FullName { get; set; } = string.Empty;

    [StringLength(100)]
    public string? Slug { get; set; }

    [Required(ErrorMessage = "عنوان تخصصی الزامی است.")]
    [StringLength(100)]
    public string Title { get; set; } = string.Empty;

    [StringLength(300, ErrorMessage = "معرفی کوتاه حداکثر ۳۰۰ کاراکتر است.")]
    public string? ShortBio { get; set; }

    public string? Bio { get; set; }

    [StringLength(500)]
    public string? PhotoUrl { get; set; }

    public List<string>? Specialties { get; set; }

    [Range(0, 60, ErrorMessage = "سابقه کار باید بین ۰ تا ۶۰ سال باشد.")]
    public int YearsOfExperience { get; set; }

    [Range(15, 180, ErrorMessage = "مدت جلسه باید بین ۱۵ تا ۱۸۰ دقیقه باشد.")]
    public int SessionMinutes { get; set; } = 60;

    [Range(0, 100_000_000, ErrorMessage = "هزینه جلسه معتبر نیست.")]
    public int? SessionFee { get; set; }

    public bool OffersOnline { get; set; } = true;

    public bool OffersInPerson { get; set; }

    public string? Accent { get; set; }

    public bool IsActive { get; set; } = true;

    public int DisplayOrder { get; set; }

    public List<WorkingHoursDto>? Schedule { get; set; }

    /// <summary>Mobile number for the therapist panel. Empty removes panel access.</summary>
    public string? LoginPhone { get; set; }

    /// <summary>Sets a new panel password; leave empty to keep the current one.</summary>
    [StringLength(100, MinimumLength = 8, ErrorMessage = "رمز عبور باید حداقل ۸ کاراکتر باشد.")]
    public string? NewPassword { get; set; }
}

public record AvailabilityDayDto(string Date, DayOfWeek DayOfWeek, IReadOnlyList<SlotDto> Slots);

public record SlotDto(string Time, bool Available);
