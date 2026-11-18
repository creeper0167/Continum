using Continum.Api.Contracts;
using Continum.Api.Data;
using Continum.Api.Models;
using Continum.Api.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace Continum.Api.Controllers;

[ApiController]
[Route("api/admin/appointments")]
[Authorize(Roles = "Admin")]
public class AdminAppointmentsController(AppDbContext db, BookingService booking, TimeProvider clock) : ControllerBase
{
    /// <param name="scope">"upcoming" (default) or "past".</param>
    [HttpGet]
    public async Task<PagedResult<AdminAppointmentDto>> List(
        [FromQuery] AppointmentStatus? status = null,
        [FromQuery] int? therapistId = null,
        [FromQuery] string scope = "upcoming",
        [FromQuery] int page = 1,
        [FromQuery] int pageSize = 30,
        CancellationToken ct = default)
    {
        page = Math.Max(1, page);
        pageSize = Math.Clamp(pageSize, 1, 100);
        var now = booking.LocalNow;

        var query = db.Appointments.AsNoTracking().Include(a => a.Therapist).AsQueryable();
        if (status is not null) query = query.Where(a => a.Status == status);
        if (therapistId is not null) query = query.Where(a => a.TherapistId == therapistId);

        query = scope == "past"
            ? query.Where(a => a.StartsAt < now).OrderByDescending(a => a.StartsAt)
            : query.Where(a => a.StartsAt >= now).OrderBy(a => a.StartsAt);

        var total = await query.CountAsync(ct);
        var items = await query.Skip((page - 1) * pageSize).Take(pageSize).ToListAsync(ct);
        return new PagedResult<AdminAppointmentDto>(items.Select(AdminAppointmentDto.From).ToList(), page, pageSize, total);
    }

    [HttpPatch("{id:int}/status")]
    public async Task<ActionResult<AdminAppointmentDto>> UpdateStatus(int id, UpdateAppointmentStatusRequest request, CancellationToken ct)
    {
        var appointment = await db.Appointments.Include(a => a.Therapist).SingleOrDefaultAsync(a => a.Id == id, ct);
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
            // Re-activating a cancelled appointment whose slot was booked by someone else.
            return Problem(statusCode: StatusCodes.Status409Conflict, title: "این زمان اکنون نوبت دیگری دارد.");
        }

        return AdminAppointmentDto.From(appointment);
    }
}
