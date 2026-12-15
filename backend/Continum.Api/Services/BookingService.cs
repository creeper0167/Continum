using System.Globalization;
using System.Text.RegularExpressions;
using Continum.Api.Contracts;
using Continum.Api.Data;
using Continum.Api.Models;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Options;

namespace Continum.Api.Services;

public class BookingOptions
{
    public const string SectionName = "Booking";

    /// <summary>IANA time zone of the clinic. Schedules and appointments are stored in this local time.</summary>
    public string TimeZone { get; set; } = "Asia/Tehran";

    /// <summary>Slots starting sooner than this are not bookable.</summary>
    public int MinLeadMinutes { get; set; } = 120;

    /// <summary>How far ahead visitors can book.</summary>
    public int MaxDaysAhead { get; set; } = 30;
}

public partial class BookingService(AppDbContext db, TimeProvider clock, IOptions<BookingOptions> options)
{
    private readonly BookingOptions _options = options.Value;
    private readonly TimeZoneInfo _zone = TimeZoneInfo.FindSystemTimeZoneById(options.Value.TimeZone);

    public DateTime LocalNow => TimeZoneInfo.ConvertTime(clock.GetUtcNow(), _zone).DateTime;

    public int MaxDaysAhead => _options.MaxDaysAhead;

    /// <summary>Converts a UTC timestamp to clinic-local time.</summary>
    public DateTime ToLocal(DateTime utc) =>
        TimeZoneInfo.ConvertTimeFromUtc(DateTime.SpecifyKind(utc, DateTimeKind.Utc), _zone);

    public async Task<IReadOnlyList<AvailabilityDayDto>> GetAvailabilityAsync(
        Therapist therapist, DateOnly from, int days, CancellationToken ct)
    {
        var today = DateOnly.FromDateTime(LocalNow);
        if (from < today) from = today;
        var lastDay = today.AddDays(_options.MaxDaysAhead - 1);
        var to = from.AddDays(days - 1);
        if (to > lastDay) to = lastDay;
        if (to < from) return [];

        var rangeStart = from.ToDateTime(TimeOnly.MinValue);
        var rangeEnd = to.AddDays(1).ToDateTime(TimeOnly.MinValue);
        var booked = await BookedAsync(therapist.Id, rangeStart, rangeEnd, ct);

        var earliest = LocalNow.AddMinutes(_options.MinLeadMinutes);
        var result = new List<AvailabilityDayDto>();

        for (var date = from; date <= to; date = date.AddDays(1))
        {
            var slots = SlotsFor(therapist, date)
                .Select(start => new SlotDto(start.ToString("HH:mm"), start >= earliest && !Overlaps(booked, therapist, start)))
                .ToList();
            result.Add(new AvailabilityDayDto(date.ToString("yyyy-MM-dd"), date.DayOfWeek, slots));
        }

        return result;
    }

    /// <summary>Returns an error message when the slot can't be booked, otherwise null.</summary>
    public async Task<string?> ValidateSlotAsync(Therapist therapist, DateTime startsAt, CancellationToken ct)
    {
        if (startsAt < LocalNow.AddMinutes(_options.MinLeadMinutes))
            return "این زمان دیگر قابل رزرو نیست.";

        if (DateOnly.FromDateTime(startsAt) > DateOnly.FromDateTime(LocalNow).AddDays(_options.MaxDaysAhead - 1))
            return "این تاریخ هنوز برای رزرو باز نشده است.";

        if (!SlotsFor(therapist, DateOnly.FromDateTime(startsAt)).Contains(startsAt))
            return "این زمان در برنامه کاری درمانگر نیست.";

        var booked = await BookedAsync(therapist.Id, startsAt.Date, startsAt.Date.AddDays(1), ct);
        return Overlaps(booked, therapist, startsAt) ? "این زمان به تازگی رزرو شده است. لطفاً زمان دیگری انتخاب کنید." : null;
    }

    /// <summary>Start and length of the active bookings in [from, to).</summary>
    private async Task<List<(DateTime Start, int Minutes)>> BookedAsync(
        int therapistId, DateTime from, DateTime to, CancellationToken ct) =>
        (await db.Appointments.AsNoTracking()
            .Where(a => a.TherapistId == therapistId && a.Status != AppointmentStatus.Cancelled
                        && a.StartsAt >= from && a.StartsAt < to)
            .Select(a => new { a.StartsAt, a.DurationMinutes })
            .ToListAsync(ct))
        .Select(a => (a.StartsAt, a.DurationMinutes))
        .ToList();

    /// <summary>
    /// Compares whole sessions, not just start times: bookings made before the session length or
    /// working hours changed no longer line up with the slots.
    /// </summary>
    private static bool Overlaps(List<(DateTime Start, int Minutes)> booked, Therapist therapist, DateTime start)
    {
        var end = start.AddMinutes(Math.Max(15, therapist.SessionMinutes));
        return booked.Any(b => b.Start < end && start < b.Start.AddMinutes(b.Minutes));
    }

    private static IEnumerable<DateTime> SlotsFor(Therapist therapist, DateOnly date)
    {
        var step = TimeSpan.FromMinutes(Math.Max(15, therapist.SessionMinutes));
        foreach (var hours in therapist.Schedule.Where(h => h.Day == date.DayOfWeek).OrderBy(h => h.Start))
        {
            var end = date.ToDateTime(hours.End);
            for (var start = date.ToDateTime(hours.Start); start + step <= end; start += step)
            {
                yield return start;
            }
        }
    }

    public static bool TryParseLocal(string value, out DateTime result) =>
        DateTime.TryParseExact(value, ["yyyy-MM-ddTHH:mm", "yyyy-MM-ddTHH:mm:ss"], CultureInfo.InvariantCulture,
            DateTimeStyles.None, out result);

    /// <summary>
    /// Parses a calendar range of local dates ("yyyy-MM-dd", both inclusive) into [start, end) bounds.
    /// The range may span at most <paramref name="maxDays"/> days.
    /// </summary>
    public static bool TryParseRange(string? from, string? to, out DateTime start, out DateTime end, int maxDays = 62)
    {
        start = end = default;
        if (!DateOnly.TryParseExact(from, "yyyy-MM-dd", CultureInfo.InvariantCulture, DateTimeStyles.None, out var first) ||
            !DateOnly.TryParseExact(to, "yyyy-MM-dd", CultureInfo.InvariantCulture, DateTimeStyles.None, out var last) ||
            last < first || last.DayNumber - first.DayNumber >= maxDays)
        {
            return false;
        }

        start = first.ToDateTime(TimeOnly.MinValue);
        end = last.AddDays(1).ToDateTime(TimeOnly.MinValue);
        return true;
    }

    /// <summary>Normalizes Persian digits, spaces and +98 prefixes to 09xxxxxxxxx; returns null if invalid.</summary>
    public static string? NormalizeMobile(string input)
    {
        var digits = NonDigits().Replace(TextHelpers.NormalizePersian(input), "");
        if (digits.StartsWith("0098")) digits = "0" + digits[4..];
        else if (digits.StartsWith("98") && digits.Length == 12) digits = "0" + digits[2..];
        else if (digits.Length == 10 && digits.StartsWith('9')) digits = "0" + digits;
        return IranMobile().IsMatch(digits) ? digits : null;
    }

    [GeneratedRegex(@"\D")]
    private static partial Regex NonDigits();

    [GeneratedRegex(@"^09\d{9}$")]
    private static partial Regex IranMobile();
}
