using Continum.Api.Contracts;
using Continum.Api.Data;
using Continum.Api.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace Continum.Api.Controllers;

/// <summary>
/// The signed-in therapist's own public profile. Name, title, licence, address, visibility and
/// panel access stay with the admin.
/// </summary>
[ApiController]
[Route("api/therapist/profile")]
[Authorize(Roles = Roles.Therapist)]
public class TherapistProfileController(AppDbContext db, TimeProvider clock, ImageUploads uploads) : ControllerBase
{
    [HttpGet]
    public async Task<ActionResult<AdminTherapistDto>> Get(CancellationToken ct)
    {
        var me = await db.FindCurrentTherapistAsync(User, ct);
        return me is null ? SessionInvalid() : AdminTherapistDto.From(me);
    }

    [HttpPut]
    public async Task<ActionResult<AdminTherapistDto>> Update(TherapistProfileRequest request, CancellationToken ct)
    {
        var me = await db.FindCurrentTherapistAsync(User, ct);
        if (me is null) return SessionInvalid();

        // Only images uploaded to this site, so a profile can't make visitors load a third-party URL.
        var photo = request.PhotoUrl?.Trim();
        if (!string.IsNullOrEmpty(photo) && photo != me.PhotoUrl && !photo.StartsWith("/uploads/", StringComparison.Ordinal))
            return FieldError(nameof(request.PhotoUrl), "تصویر را از همین صفحه بارگذاری کنید.");

        var error = TherapistProfile.Validate(request, out var schedule);
        if (error is not null) return FieldError(error.Value.Field, error.Value.Message);

        TherapistProfile.Apply(me, request, schedule);
        me.UpdatedAt = clock.GetUtcNow().UtcDateTime;
        await db.SaveChangesAsync(ct);
        return AdminTherapistDto.From(me);
    }

    [HttpPost("photo")]
    [RequestSizeLimit(ImageUploads.MaxFileSize + 64 * 1024)]
    public async Task<ActionResult<UploadResponse>> Photo(IFormFile file, CancellationToken ct)
    {
        if (await db.FindCurrentTherapistAsync(User, ct) is null) return SessionInvalid();

        var (url, error) = await uploads.SaveAsync(file, ct);
        return url is null
            ? Problem(statusCode: StatusCodes.Status400BadRequest, title: error)
            : new UploadResponse(url);
    }

    private ObjectResult SessionInvalid() =>
        Problem(statusCode: StatusCodes.Status401Unauthorized, title: "نشست شما معتبر نیست. دوباره وارد شوید.");

    private ActionResult FieldError(string field, string message)
    {
        ModelState.AddModelError(field, message);
        return ValidationProblem(ModelState);
    }
}
