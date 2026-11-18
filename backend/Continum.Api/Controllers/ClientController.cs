using Continum.Api.Contracts;
using Continum.Api.Data;
using Continum.Api.Models;
using Continum.Api.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Options;

namespace Continum.Api.Controllers;

/// <summary>The signed-in client's own sessions and private journal.</summary>
[ApiController]
[Route("api/client")]
[Authorize(Roles = Roles.Client)]
public class ClientController(AppDbContext db, BookingService booking, TimeProvider clock, IOptions<VideoOptions> video) : ControllerBase
{
    private int ClientId => User.GetUserId();

    // ---------- Sessions ----------

    /// <summary>Sessions between two local dates (inclusive), for the calendar. At most 62 days.</summary>
    [HttpGet("appointments")]
    public async Task<ActionResult<IReadOnlyList<ClientAppointmentDto>>> Appointments(
        [FromQuery] string? from, [FromQuery] string? to, CancellationToken ct)
    {
        if (!BookingService.TryParseRange(from, to, out var start, out var end))
            return Problem(statusCode: StatusCodes.Status400BadRequest, title: "بازه تاریخ معتبر نیست.");

        var now = booking.LocalNow;
        var items = await db.Appointments.AsNoTracking().Include(a => a.Therapist)
            .Where(a => a.ClientId == ClientId && a.StartsAt >= start && a.StartsAt < end)
            .OrderBy(a => a.StartsAt)
            .ToListAsync(ct);
        return items.Select(a => ClientAppointmentDto.From(a, now, video.Value)).ToList();
    }

    /// <summary>Active sessions that haven't ended yet (including one in progress), soonest first.</summary>
    [HttpGet("appointments/upcoming")]
    public async Task<IReadOnlyList<ClientAppointmentDto>> Upcoming([FromQuery] int limit = 5, CancellationToken ct = default)
    {
        var now = booking.LocalNow;
        var earliestStart = now.AddMinutes(-180); // longest possible session
        var items = await db.Appointments.AsNoTracking().Include(a => a.Therapist)
            .Where(a => a.ClientId == ClientId && a.Status != AppointmentStatus.Cancelled && a.StartsAt >= earliestStart)
            .OrderBy(a => a.StartsAt)
            .ToListAsync(ct);
        return items
            .Where(a => a.StartsAt.AddMinutes(a.DurationMinutes) > now)
            .Take(Math.Clamp(limit, 1, 50))
            .Select(a => ClientAppointmentDto.From(a, now, video.Value))
            .ToList();
    }

    [HttpPost("appointments/{id:int}/cancel")]
    public async Task<ActionResult<ClientAppointmentDto>> Cancel(int id, CancellationToken ct)
    {
        var appointment = await db.Appointments.Include(a => a.Therapist)
            .SingleOrDefaultAsync(a => a.Id == id && a.ClientId == ClientId, ct);
        if (appointment is null)
            return Problem(statusCode: StatusCodes.Status404NotFound, title: "نوبت پیدا نشد.");

        var now = booking.LocalNow;
        if (appointment.Status == AppointmentStatus.Cancelled || appointment.StartsAt <= now)
            return Problem(statusCode: StatusCodes.Status409Conflict, title: "این نوبت قابل لغو نیست.");

        appointment.Status = AppointmentStatus.Cancelled;
        appointment.UpdatedAt = clock.GetUtcNow().UtcDateTime;
        await db.SaveChangesAsync(ct);
        return ClientAppointmentDto.From(appointment, now, video.Value);
    }

    // ---------- Journal ----------

    [HttpGet("journal")]
    public async Task<PagedResult<JournalEntryDto>> Journal(
        [FromQuery] int page = 1, [FromQuery] int pageSize = 10, [FromQuery] string? q = null, CancellationToken ct = default)
    {
        page = Math.Max(1, page);
        pageSize = Math.Clamp(pageSize, 1, 50);

        var query = db.JournalEntries.AsNoTracking().Where(e => e.ClientId == ClientId);
        if (!string.IsNullOrWhiteSpace(q))
        {
            var term = TextHelpers.NormalizePersian(q.Trim());
            query = query.Where(e => e.Content.Contains(term) || (e.Title != null && e.Title.Contains(term)));
        }

        var total = await query.CountAsync(ct);
        var items = await query.OrderByDescending(e => e.CreatedAt)
            .Skip((page - 1) * pageSize).Take(pageSize)
            .ToListAsync(ct);
        return new PagedResult<JournalEntryDto>(items.Select(JournalEntryDto.From).ToList(), page, pageSize, total);
    }

    [HttpGet("journal/{id:int}")]
    public async Task<ActionResult<JournalEntryDto>> GetEntry(int id, CancellationToken ct)
    {
        var entry = await db.JournalEntries.AsNoTracking().SingleOrDefaultAsync(e => e.Id == id && e.ClientId == ClientId, ct);
        return entry is null ? EntryNotFound() : JournalEntryDto.From(entry);
    }

    [HttpPost("journal")]
    public async Task<ActionResult<JournalEntryDto>> CreateEntry(SaveJournalEntryRequest request, CancellationToken ct)
    {
        if (string.IsNullOrWhiteSpace(request.Content)) return EmptyContent();

        var now = clock.GetUtcNow().UtcDateTime;
        var entry = new JournalEntry
        {
            ClientId = ClientId,
            Title = string.IsNullOrWhiteSpace(request.Title) ? null : request.Title.Trim(),
            Content = request.Content.Trim(),
            Mood = request.Mood,
            CreatedAt = now,
            UpdatedAt = now,
        };
        db.JournalEntries.Add(entry);
        await db.SaveChangesAsync(ct);
        return CreatedAtAction(nameof(GetEntry), new { id = entry.Id }, JournalEntryDto.From(entry));
    }

    [HttpPut("journal/{id:int}")]
    public async Task<ActionResult<JournalEntryDto>> UpdateEntry(int id, SaveJournalEntryRequest request, CancellationToken ct)
    {
        if (string.IsNullOrWhiteSpace(request.Content)) return EmptyContent();

        var entry = await db.JournalEntries.SingleOrDefaultAsync(e => e.Id == id && e.ClientId == ClientId, ct);
        if (entry is null) return EntryNotFound();

        entry.Title = string.IsNullOrWhiteSpace(request.Title) ? null : request.Title.Trim();
        entry.Content = request.Content.Trim();
        entry.Mood = request.Mood;
        entry.UpdatedAt = clock.GetUtcNow().UtcDateTime;
        await db.SaveChangesAsync(ct);
        return JournalEntryDto.From(entry);
    }

    [HttpDelete("journal/{id:int}")]
    public async Task<IActionResult> DeleteEntry(int id, CancellationToken ct)
    {
        var deleted = await db.JournalEntries.Where(e => e.Id == id && e.ClientId == ClientId).ExecuteDeleteAsync(ct);
        return deleted == 0 ? EntryNotFound() : NoContent();
    }

    private ObjectResult EntryNotFound() =>
        Problem(statusCode: StatusCodes.Status404NotFound, title: "یادداشت پیدا نشد.");

    private ActionResult EmptyContent()
    {
        ModelState.AddModelError(nameof(SaveJournalEntryRequest.Content), "متن یادداشت را بنویسید.");
        return ValidationProblem(ModelState);
    }
}
