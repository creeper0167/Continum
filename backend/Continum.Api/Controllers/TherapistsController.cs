using Continum.Api.Contracts;
using Continum.Api.Data;
using Continum.Api.Services;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace Continum.Api.Controllers;

/// <summary>Public therapist directory and availability.</summary>
[ApiController]
[Route("api/therapists")]
public class TherapistsController(AppDbContext db, BookingService booking) : ControllerBase
{
    [HttpGet]
    public async Task<IReadOnlyList<TherapistCardDto>> List(CancellationToken ct) =>
        (await db.Therapists.AsNoTracking()
            .Where(t => t.IsActive)
            .OrderBy(t => t.DisplayOrder).ThenBy(t => t.Id)
            .ToListAsync(ct))
        .Select(TherapistCardDto.From)
        .ToList();

    [HttpGet("{slug}")]
    public async Task<ActionResult<TherapistDetailDto>> Get(string slug, CancellationToken ct)
    {
        var therapist = await db.Therapists.AsNoTracking().SingleOrDefaultAsync(t => t.Slug == slug && t.IsActive, ct);
        return therapist is null ? NotFoundProblem() : TherapistDetailDto.From(therapist);
    }

    /// <summary>Bookable slots per day, in the clinic's local time.</summary>
    [HttpGet("{slug}/availability")]
    public async Task<ActionResult<IReadOnlyList<AvailabilityDayDto>>> Availability(
        string slug,
        [FromQuery] DateOnly? from = null,
        [FromQuery] int days = 14,
        CancellationToken ct = default)
    {
        var therapist = await db.Therapists.AsNoTracking().SingleOrDefaultAsync(t => t.Slug == slug && t.IsActive, ct);
        if (therapist is null) return NotFoundProblem();

        var start = from ?? DateOnly.FromDateTime(booking.LocalNow);
        return Ok(await booking.GetAvailabilityAsync(therapist, start, Math.Clamp(days, 1, 31), ct));
    }

    [HttpGet("slugs")]
    public async Task<IReadOnlyList<string>> Slugs(CancellationToken ct) =>
        await db.Therapists.AsNoTracking().Where(t => t.IsActive).Select(t => t.Slug).ToListAsync(ct);

    private ObjectResult NotFoundProblem() =>
        Problem(statusCode: StatusCodes.Status404NotFound, title: "درمانگر پیدا نشد.");
}
