using Continum.Api.Contracts;
using Continum.Api.Models;

namespace Continum.Api.Services;

/// <summary>Validation and mapping shared by the admin editor and the therapist's own profile page.</summary>
public static class TherapistProfile
{
    public static readonly string[] Accents = ["teal", "sky", "violet", "rose", "amber", "lime"];

    /// <summary>Returns the first invalid field, or null; <paramref name="schedule"/> is the parsed weekly hours.</summary>
    public static (string Field, string Message)? Validate(TherapistProfileRequest request, out List<WorkingHours> schedule)
    {
        schedule = [];
        if (!request.OffersOnline && !request.OffersInPerson)
            return (nameof(request.OffersOnline), "حداقل یک نوع جلسه (آنلاین یا حضوری) را انتخاب کنید.");

        foreach (var item in request.Schedule ?? [])
        {
            if (!TimeOnly.TryParse(item.Start, out var start) || !TimeOnly.TryParse(item.End, out var end) || end <= start)
                return (nameof(request.Schedule), "ساعت‌های کاری معتبر نیستند؛ ساعت پایان باید بعد از شروع باشد.");
            schedule.Add(new WorkingHours { Day = item.Day, Start = start, End = end });
        }

        return null;
    }

    public static void Apply(Therapist therapist, TherapistProfileRequest request, List<WorkingHours> schedule)
    {
        therapist.ShortBio = request.ShortBio?.Trim() ?? string.Empty;
        therapist.Bio = request.Bio?.Trim() ?? string.Empty;
        therapist.PhotoUrl = string.IsNullOrWhiteSpace(request.PhotoUrl) ? null : request.PhotoUrl.Trim();
        therapist.Specialties = TextHelpers.NormalizeTags(request.Specialties);
        therapist.Approaches = TextHelpers.NormalizeTags(request.Approaches);
        therapist.Languages = TextHelpers.NormalizeTags(request.Languages);
        // Longer than a tag, and kept as typed (digits included).
        therapist.Education = (request.Education ?? [])
            .Select(e => e.Trim())
            .Where(e => e.Length > 0)
            .Select(e => e.Length > 150 ? e[..150] : e)
            .Take(10)
            .ToList();
        therapist.YearsOfExperience = request.YearsOfExperience;
        therapist.SessionMinutes = request.SessionMinutes;
        therapist.SessionFee = request.SessionFee is > 0 ? request.SessionFee : null;
        therapist.OffersOnline = request.OffersOnline;
        therapist.OffersInPerson = request.OffersInPerson;
        therapist.Accent = Accents.Contains(request.Accent) ? request.Accent! : "teal";
        therapist.Schedule = schedule;
    }
}
