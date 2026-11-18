using Continum.Api.Contracts;
using Continum.Api.Data;
using Continum.Api.Models;
using Continum.Api.Services;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;
using Microsoft.EntityFrameworkCore;

namespace Continum.Api.Controllers;

/// <summary>Public booking endpoint. New appointments start as Pending until an admin confirms them.</summary>
[ApiController]
[Route("api/appointments")]
public class AppointmentsController(AppDbContext db, BookingService booking, TimeProvider clock) : ControllerBase
{
    [HttpPost]
    [EnableRateLimiting("booking")]
    public async Task<ActionResult<AppointmentCreatedDto>> Create(CreateAppointmentRequest request, CancellationToken ct)
    {
        var therapist = await db.Therapists.SingleOrDefaultAsync(t => t.Slug == request.TherapistSlug && t.IsActive, ct);
        if (therapist is null)
            return Problem(statusCode: StatusCodes.Status404NotFound, title: "درمانگر پیدا نشد.");

        var phone = BookingService.NormalizeMobile(request.ClientPhone);
        if (phone is null)
            return FieldError(nameof(request.ClientPhone), "شماره موبایل معتبر نیست (مثال: ۰۹۱۲۳۴۵۶۷۸۹).");

        if (!BookingService.TryParseLocal(request.StartsAt, out var startsAt))
            return FieldError(nameof(request.StartsAt), "زمان انتخاب‌شده معتبر نیست.");

        var offered = request.SessionType == SessionType.Online ? therapist.OffersOnline : therapist.OffersInPerson;
        if (!offered)
            return FieldError(nameof(request.SessionType), "این نوع جلسه توسط درمانگر ارائه نمی‌شود.");

        var slotError = await booking.ValidateSlotAsync(therapist, startsAt, ct);
        if (slotError is not null)
            return Problem(statusCode: StatusCodes.Status409Conflict, title: slotError);

        var now = clock.GetUtcNow().UtcDateTime;
        var appointment = new Appointment
        {
            TherapistId = therapist.Id,
            StartsAt = startsAt,
            DurationMinutes = therapist.SessionMinutes,
            SessionType = request.SessionType,
            ClientName = request.ClientName.Trim(),
            ClientPhone = phone,
            Note = string.IsNullOrWhiteSpace(request.Note) ? null : request.Note.Trim(),
            CreatedAt = now,
            UpdatedAt = now,
        };
        db.Appointments.Add(appointment);

        try
        {
            await db.SaveChangesAsync(ct);
        }
        catch (DbUpdateException)
        {
            // The unique index caught a booking that landed between our check and the insert.
            return Problem(statusCode: StatusCodes.Status409Conflict,
                title: "این زمان به تازگی رزرو شده است. لطفاً زمان دیگری انتخاب کنید.");
        }

        return StatusCode(StatusCodes.Status201Created, new AppointmentCreatedDto(
            appointment.Id, therapist.FullName, appointment.StartsAt.ToString("yyyy-MM-ddTHH:mm"),
            appointment.DurationMinutes, appointment.SessionType, appointment.Status));
    }

    private ActionResult FieldError(string field, string message)
    {
        ModelState.AddModelError(field, message);
        return ValidationProblem(ModelState);
    }
}
