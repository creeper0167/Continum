using Continum.Api.Contracts;
using Continum.Api.Data;
using Continum.Api.Models;
using Continum.Api.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Options;

namespace Continum.Api.Controllers;

/// <summary>
/// The signed-in therapist's dashboard, calendar, clients and private notes.
/// A therapist only ever sees clients who have booked with them.
/// </summary>
[ApiController]
[Route("api/therapist")]
[Authorize(Roles = Roles.Therapist)]
public class TherapistPanelController(
    AppDbContext db, BookingService booking, TimeProvider clock, IOptions<VideoOptions> video) : ControllerBase
{
    private TherapistAppointmentDto Dto(Appointment a) => TherapistAppointmentDto.From(a, booking.LocalNow, video.Value);

    [HttpGet("dashboard")]
    public async Task<ActionResult<TherapistDashboardDto>> Dashboard(CancellationToken ct)
    {
        var me = await db.FindCurrentTherapistAsync(User, ct);
        if (me is null) return SessionInvalid();

        var now = booking.LocalNow;
        var today = now.Date;
        var tomorrow = today.AddDays(1);
        var weekEnd = today.AddDays(7);

        var active = db.Appointments.AsNoTracking()
            .Where(a => a.TherapistId == me.Id && a.Status != AppointmentStatus.Cancelled);

        var todays = await active.Where(a => a.StartsAt >= today && a.StartsAt < tomorrow)
            .OrderBy(a => a.StartsAt).ToListAsync(ct);
        var pending = await active.Where(a => a.Status == AppointmentStatus.Pending && a.StartsAt >= now)
            .OrderBy(a => a.StartsAt).ToListAsync(ct);
        var upcoming = await active.Where(a => a.StartsAt >= tomorrow)
            .OrderBy(a => a.StartsAt).Take(5).ToListAsync(ct);
        var weekCount = await active.CountAsync(a => a.StartsAt >= today && a.StartsAt < weekEnd, ct);
        var clientCount = await active.Where(a => a.ClientId != null).Select(a => a.ClientId).Distinct().CountAsync(ct);

        return new TherapistDashboardDto(
            TherapistSelfDto.From(me), todays.Count, pending.Count, weekCount, clientCount,
            todays.Select(Dto).ToList(),
            pending.Take(10).Select(Dto).ToList(),
            upcoming.Select(Dto).ToList());
    }

    /// <summary>Sessions between two local dates (inclusive), for the calendar. At most 62 days.</summary>
    [HttpGet("appointments")]
    public async Task<ActionResult<IReadOnlyList<TherapistAppointmentDto>>> Appointments(
        [FromQuery] string? from, [FromQuery] string? to, CancellationToken ct)
    {
        var me = await db.FindCurrentTherapistAsync(User, ct);
        if (me is null) return SessionInvalid();

        if (!BookingService.TryParseRange(from, to, out var start, out var end))
            return Problem(statusCode: StatusCodes.Status400BadRequest, title: "بازه تاریخ معتبر نیست.");

        var items = await db.Appointments.AsNoTracking()
            .Where(a => a.TherapistId == me.Id && a.StartsAt >= start && a.StartsAt < end)
            .OrderBy(a => a.StartsAt)
            .ToListAsync(ct);
        return items.Select(Dto).ToList();
    }

    [HttpPatch("appointments/{id:int}/status")]
    public async Task<ActionResult<TherapistAppointmentDto>> UpdateStatus(int id, UpdateAppointmentStatusRequest request, CancellationToken ct)
    {
        var me = await db.FindCurrentTherapistAsync(User, ct);
        if (me is null) return SessionInvalid();

        var appointment = await db.Appointments.SingleOrDefaultAsync(a => a.Id == id && a.TherapistId == me.Id, ct);
        if (appointment is null)
            return Problem(statusCode: StatusCodes.Status404NotFound, title: "نوبت پیدا نشد.");

        appointment.Status = request.Status;
        appointment.UpdatedAt = clock.GetUtcNow().UtcDateTime;

        try
        {
            await db.SaveChangesAsync(ct);
        }
        catch (DbUpdateException)
        {
            return Problem(statusCode: StatusCodes.Status409Conflict, title: "این زمان اکنون نوبت دیگری دارد.");
        }

        return Dto(appointment);
    }

    /// <summary>The transcript of one of the therapist's own sessions, as a timed dialogue.</summary>
    [HttpGet("appointments/{id:int}/transcript")]
    public async Task<ActionResult<SessionTranscriptDto>> Transcript(int id, CancellationToken ct)
    {
        var me = await db.FindCurrentTherapistAsync(User, ct);
        if (me is null) return SessionInvalid();

        var appointment = await db.Appointments.AsNoTracking().SingleOrDefaultAsync(a => a.Id == id && a.TherapistId == me.Id, ct);
        var transcript = appointment is null ? null : await db.SessionTranscripts.AsNoTracking()
            .Include(t => t.Segments.OrderBy(s => s.StartsAt))
            .SingleOrDefaultAsync(t => t.AppointmentId == id, ct);
        if (appointment is null || transcript is null)
            return Problem(statusCode: StatusCodes.Status404NotFound, title: "متنی برای این جلسه وجود ندارد.");

        var origin = transcript.Segments.Count > 0 ? transcript.Segments.Min(s => s.StartsAt) : transcript.StartedAt;
        var lines = transcript.Segments
            .Select(s => new TranscriptLineDto(
                s.Role,
                booking.ToLocal(s.StartsAt).ToString("HH:mm:ss"),
                (int)Math.Max(0, (s.StartsAt - origin).TotalSeconds),
                s.Text))
            .ToList();

        return new SessionTranscriptDto(appointment.Id, appointment.ClientName, appointment.StartsAt.ToString("yyyy-MM-ddTHH:mm"),
            transcript.Status, transcript.Error, lines);
    }

    [HttpGet("clients")]
    public async Task<ActionResult<IReadOnlyList<TherapistClientDto>>> Clients([FromQuery] string? q, CancellationToken ct)
    {
        var me = await db.FindCurrentTherapistAsync(User, ct);
        if (me is null) return SessionInvalid();

        var appointments = await db.Appointments.AsNoTracking()
            .Where(a => a.TherapistId == me.Id && a.ClientId != null)
            .Select(a => new { ClientId = a.ClientId!.Value, a.StartsAt, a.Status })
            .ToListAsync(ct);
        var ids = appointments.Select(a => a.ClientId).Distinct().ToList();

        var clientsQuery = db.Clients.AsNoTracking().Where(c => ids.Contains(c.Id));
        if (!string.IsNullOrWhiteSpace(q))
        {
            var term = TextHelpers.NormalizePersian(q.Trim());
            clientsQuery = clientsQuery.Where(c => c.FullName.Contains(term) || c.Phone.Contains(term));
        }
        var clients = await clientsQuery.ToListAsync(ct);

        var now = booking.LocalNow;
        return clients
            .Select(c => Summarize(c, appointments.Where(a => a.ClientId == c.Id).Select(a => (a.StartsAt, a.Status)), now))
            .OrderBy(c => c.NextSessionAt is null)
            .ThenBy(c => c.NextSessionAt)
            .ThenByDescending(c => c.LastSessionAt)
            .ToList();
    }

    [HttpGet("clients/{clientId:int}")]
    public async Task<ActionResult<TherapistClientDetailDto>> Client(int clientId, CancellationToken ct)
    {
        var me = await db.FindCurrentTherapistAsync(User, ct);
        if (me is null) return SessionInvalid();

        var appointments = await db.Appointments.AsNoTracking()
            .Where(a => a.TherapistId == me.Id && a.ClientId == clientId)
            .OrderByDescending(a => a.StartsAt)
            .ToListAsync(ct);
        if (appointments.Count == 0) return ClientNotFound();

        var client = await db.Clients.AsNoTracking().SingleAsync(c => c.Id == clientId, ct);
        var notes = await db.TherapistNotes.AsNoTracking()
            .Where(n => n.TherapistId == me.Id && n.ClientId == clientId)
            .OrderByDescending(n => n.CreatedAt)
            .ToListAsync(ct);

        var ids = appointments.Select(a => a.Id).ToList();
        var firstJoins = (await db.SessionAttendances.AsNoTracking()
                .Where(x => ids.Contains(x.AppointmentId) && x.Role == "client")
                .Select(x => new { x.AppointmentId, x.JoinedAt })
                .ToListAsync(ct))
            .GroupBy(x => x.AppointmentId)
            .ToDictionary(g => g.Key, g => booking.ToLocal(g.Min(x => x.JoinedAt)).ToString("yyyy-MM-ddTHH:mm"));

        var transcripts = await db.SessionTranscripts.AsNoTracking()
            .Where(t => ids.Contains(t.AppointmentId))
            .ToDictionaryAsync(t => t.AppointmentId, t => t.Status, ct);

        var now = booking.LocalNow;
        return new TherapistClientDetailDto(
            Summarize(client, appointments.Select(a => (a.StartsAt, a.Status)), now),
            appointments.Select(a => TherapistAppointmentDto.From(
                a, now, video.Value, firstJoins.GetValueOrDefault(a.Id),
                transcripts.TryGetValue(a.Id, out var t) ? t : null)).ToList(),
            notes.Select(TherapistNoteDto.From).ToList());
    }

    [HttpPost("clients/{clientId:int}/notes")]
    public async Task<ActionResult<TherapistNoteDto>> AddNote(int clientId, CreateTherapistNoteRequest request, CancellationToken ct)
    {
        var me = await db.FindCurrentTherapistAsync(User, ct);
        if (me is null) return SessionInvalid();

        if (!await db.Appointments.AnyAsync(a => a.TherapistId == me.Id && a.ClientId == clientId, ct))
            return ClientNotFound();

        if (string.IsNullOrWhiteSpace(request.Content))
        {
            ModelState.AddModelError(nameof(request.Content), "متن یادداشت را بنویسید.");
            return ValidationProblem(ModelState);
        }

        var note = new TherapistNote
        {
            TherapistId = me.Id,
            ClientId = clientId,
            Content = request.Content.Trim(),
            CreatedAt = clock.GetUtcNow().UtcDateTime,
        };
        db.TherapistNotes.Add(note);
        await db.SaveChangesAsync(ct);
        return StatusCode(StatusCodes.Status201Created, TherapistNoteDto.From(note));
    }

    [HttpDelete("notes/{id:int}")]
    public async Task<IActionResult> DeleteNote(int id, CancellationToken ct)
    {
        var me = await db.FindCurrentTherapistAsync(User, ct);
        if (me is null) return SessionInvalid();

        var deleted = await db.TherapistNotes.Where(n => n.Id == id && n.TherapistId == me.Id).ExecuteDeleteAsync(ct);
        return deleted == 0
            ? Problem(statusCode: StatusCodes.Status404NotFound, title: "یادداشت پیدا نشد.")
            : NoContent();
    }

    private static TherapistClientDto Summarize(
        Client client, IEnumerable<(DateTime StartsAt, AppointmentStatus Status)> appointments, DateTime now)
    {
        var list = appointments.ToList();
        // Held sessions are confirmed ones in the past; the next session can still be pending.
        var held = list.Where(a => a.Status == AppointmentStatus.Confirmed && a.StartsAt < now).Select(a => a.StartsAt).ToList();
        var last = held.DefaultIfEmpty().Max();
        var next = list.Where(a => a.Status != AppointmentStatus.Cancelled && a.StartsAt >= now)
            .Select(a => a.StartsAt).DefaultIfEmpty().Min();
        return new TherapistClientDto(
            client.Id, client.FullName, client.Phone,
            held.Count,
            last == default ? null : last.ToString("yyyy-MM-ddTHH:mm"),
            next == default ? null : next.ToString("yyyy-MM-ddTHH:mm"),
            client.CreatedAt);
    }

    private ObjectResult SessionInvalid() =>
        Problem(statusCode: StatusCodes.Status401Unauthorized, title: "نشست شما معتبر نیست. دوباره وارد شوید.");

    private ObjectResult ClientNotFound() =>
        Problem(statusCode: StatusCodes.Status404NotFound, title: "مراجع پیدا نشد.");
}
