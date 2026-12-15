using Continum.Api.Contracts;
using Continum.Api.Data;
using Continum.Api.Models;
using Continum.Api.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace Continum.Api.Controllers;

[ApiController]
[Route("api/admin/therapists")]
[Authorize(Roles = "Admin")]
public class AdminTherapistsController(AppDbContext db, TimeProvider clock, IPasswordHasher<Therapist> hasher) : ControllerBase
{
    [HttpGet]
    public async Task<IReadOnlyList<AdminTherapistDto>> List(CancellationToken ct) =>
        (await db.Therapists.AsNoTracking().OrderBy(t => t.DisplayOrder).ThenBy(t => t.Id).ToListAsync(ct))
        .Select(AdminTherapistDto.From)
        .ToList();

    [HttpGet("{id:int}")]
    public async Task<ActionResult<AdminTherapistDto>> Get(int id, CancellationToken ct)
    {
        var therapist = await db.Therapists.AsNoTracking().SingleOrDefaultAsync(t => t.Id == id, ct);
        return therapist is null ? NotFoundProblem() : AdminTherapistDto.From(therapist);
    }

    [HttpPost]
    public async Task<ActionResult<AdminTherapistDto>> Create(SaveTherapistRequest request, CancellationToken ct)
    {
        var now = clock.GetUtcNow().UtcDateTime;
        var therapist = new Therapist { FullName = request.FullName, Slug = string.Empty, CreatedAt = now };

        var error = await ApplyAsync(therapist, request, now, ct);
        if (error is not null) return error;

        db.Therapists.Add(therapist);
        await db.SaveChangesAsync(ct);
        return CreatedAtAction(nameof(Get), new { id = therapist.Id }, AdminTherapistDto.From(therapist));
    }

    [HttpPut("{id:int}")]
    public async Task<ActionResult<AdminTherapistDto>> Update(int id, SaveTherapistRequest request, CancellationToken ct)
    {
        var therapist = await db.Therapists.SingleOrDefaultAsync(t => t.Id == id, ct);
        if (therapist is null) return NotFoundProblem();

        var error = await ApplyAsync(therapist, request, clock.GetUtcNow().UtcDateTime, ct);
        if (error is not null) return error;

        await db.SaveChangesAsync(ct);
        return AdminTherapistDto.From(therapist);
    }

    /// <summary>Accepts a waiting application: the therapist becomes public and can post.</summary>
    [HttpPost("{id:int}/approve")]
    public Task<IActionResult> Approve(int id, CancellationToken ct) =>
        DecideAsync(id, t =>
        {
            t.Approval = TherapistApproval.Approved;
            t.IsActive = true;
        }, ct);

    /// <summary>Declines a waiting application. The applicant sees the reason and can correct and resend it.</summary>
    [HttpPost("{id:int}/reject")]
    public Task<IActionResult> Reject(int id, RejectTherapistRequest request, CancellationToken ct) =>
        DecideAsync(id, t =>
        {
            t.Approval = TherapistApproval.Rejected;
            t.RejectionReason = request.Reason.Trim();
        }, ct);

    private async Task<IActionResult> DecideAsync(int id, Action<Therapist> decide, CancellationToken ct)
    {
        var therapist = await db.Therapists.SingleOrDefaultAsync(t => t.Id == id, ct);
        if (therapist is null) return NotFoundProblem();
        if (therapist.Approval != TherapistApproval.Pending)
            return Problem(statusCode: StatusCodes.Status409Conflict, title: "این درخواست قبلاً بررسی شده است.");

        decide(therapist);
        therapist.UpdatedAt = clock.GetUtcNow().UtcDateTime;
        await db.SaveChangesAsync(ct);
        return NoContent();
    }

    [HttpDelete("{id:int}")]
    public async Task<IActionResult> Delete(int id, CancellationToken ct)
    {
        if (await db.Appointments.AnyAsync(a => a.TherapistId == id, ct))
        {
            return Problem(statusCode: StatusCodes.Status409Conflict,
                title: "این درمانگر نوبت ثبت‌شده دارد. به جای حذف، او را غیرفعال کنید.");
        }

        var deleted = await db.Therapists.Where(t => t.Id == id).ExecuteDeleteAsync(ct);
        return deleted == 0 ? NotFoundProblem() : NoContent();
    }

    private async Task<ActionResult?> ApplyAsync(Therapist therapist, SaveTherapistRequest request, DateTime now, CancellationToken ct)
    {
        var fullName = TextHelpers.NormalizePersian(request.FullName.Trim());
        var slug = TextHelpers.Slugify(string.IsNullOrWhiteSpace(request.Slug) ? fullName : request.Slug);
        if (slug.Length == 0) return FieldError(nameof(request.Slug), "نامک معتبر نیست.");

        if (await db.Therapists.AnyAsync(t => t.Slug == slug && t.Id != therapist.Id, ct))
            return FieldError(nameof(request.Slug), "این نامک برای درمانگر دیگری استفاده شده است.");

        var profileError = TherapistProfile.Validate(request, out var schedule);
        if (profileError is not null) return FieldError(profileError.Value.Field, profileError.Value.Message);

        string? loginPhone = null;
        if (!string.IsNullOrWhiteSpace(request.LoginPhone))
        {
            loginPhone = BookingService.NormalizeMobile(request.LoginPhone);
            if (loginPhone is null)
                return FieldError(nameof(request.LoginPhone), "شماره موبایل ورود معتبر نیست (مثال: ۰۹۱۲۳۴۵۶۷۸۹).");
            if (await db.Therapists.AnyAsync(t => t.LoginPhone == loginPhone && t.Id != therapist.Id, ct))
                return FieldError(nameof(request.LoginPhone), "این شماره برای درمانگر دیگری ثبت شده است.");
            if (therapist.PasswordHash is null && string.IsNullOrEmpty(request.NewPassword))
                return FieldError(nameof(request.NewPassword), "برای فعال کردن ورود، یک رمز عبور تعیین کنید.");
        }

        therapist.FullName = fullName;
        therapist.Slug = slug;
        therapist.Title = request.Title.Trim();
        TherapistProfile.Apply(therapist, request, schedule);
        therapist.License = request.License?.Trim() ?? string.Empty;
        therapist.IsActive = request.IsActive;
        if (request.IsActive)
        {
            // Making someone public in the editor is an approval too.
            therapist.Approval = TherapistApproval.Approved;
            therapist.RejectionReason = null;
        }
        therapist.DisplayOrder = request.DisplayOrder;
        therapist.LoginPhone = loginPhone;
        if (loginPhone is null)
            therapist.PasswordHash = null;
        else if (!string.IsNullOrEmpty(request.NewPassword))
            therapist.PasswordHash = hasher.HashPassword(therapist, request.NewPassword);
        therapist.UpdatedAt = now;
        return null;
    }

    private ObjectResult NotFoundProblem() =>
        Problem(statusCode: StatusCodes.Status404NotFound, title: "درمانگر پیدا نشد.");

    private ActionResult FieldError(string field, string message)
    {
        ModelState.AddModelError(field, message);
        return ValidationProblem(ModelState);
    }
}
