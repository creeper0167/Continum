using Continum.Api.Contracts;
using Continum.Api.Data;
using Continum.Api.Models;
using Continum.Api.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;
using Microsoft.EntityFrameworkCore;

namespace Continum.Api.Controllers;

/// <summary>Sign-up and sign-in for clients and therapists (admins use api/auth).</summary>
[ApiController]
[Route("api/account")]
public class AccountController(
    AppDbContext db,
    TokenService tokens,
    IPasswordHasher<Client> clientHasher,
    IPasswordHasher<Therapist> therapistHasher,
    TimeProvider clock) : ControllerBase
{
    private const string BadCredentials = "شماره موبایل یا رمز عبور اشتباه است.";
    private const string PhoneTaken = "با این شماره قبلاً ثبت‌نام شده است. وارد حساب خود شوید.";
    private const string SessionInvalid = "نشست شما معتبر نیست. دوباره وارد شوید.";

    [HttpPost("register")]
    [EnableRateLimiting("login")]
    public async Task<ActionResult<AccountSessionDto>> Register(RegisterRequest request, CancellationToken ct)
    {
        var phone = BookingService.NormalizeMobile(request.Phone);
        if (phone is null)
            return FieldError(nameof(request.Phone), "شماره موبایل معتبر نیست (مثال: ۰۹۱۲۳۴۵۶۷۸۹).");

        if (await db.Clients.AnyAsync(c => c.Phone == phone, ct))
            return FieldError(nameof(request.Phone), PhoneTaken);

        var now = clock.GetUtcNow().UtcDateTime;
        var client = new Client
        {
            FullName = TextHelpers.NormalizePersian(request.FullName.Trim()),
            Phone = phone,
            CreatedAt = now,
            LastLoginAt = now,
            TranscriptionConsent = request.TranscriptionConsent,
            TranscriptionConsentAt = request.TranscriptionConsent ? now : null,
        };
        client.PasswordHash = clientHasher.HashPassword(client, request.Password);
        db.Clients.Add(client);

        try
        {
            await db.SaveChangesAsync(ct);
        }
        catch (DbUpdateException)
        {
            return FieldError(nameof(request.Phone), PhoneTaken);
        }

        var (token, expiresAt) = tokens.CreateToken(client);
        return StatusCode(StatusCodes.Status201Created,
            new AccountSessionDto(token, expiresAt, AccountRole.Client, client.FullName));
    }

    /// <summary>
    /// A therapist applies for an account. They can sign in right away, but stay hidden and can't post
    /// until the admin approves them.
    /// </summary>
    [HttpPost("register-therapist")]
    [EnableRateLimiting("login")]
    public async Task<ActionResult<AccountSessionDto>> RegisterTherapist(RegisterTherapistRequest request, CancellationToken ct)
    {
        var phone = BookingService.NormalizeMobile(request.Phone);
        if (phone is null)
            return FieldError(nameof(request.Phone), "شماره موبایل معتبر نیست (مثال: ۰۹۱۲۳۴۵۶۷۸۹).");
        if (await db.Therapists.AnyAsync(t => t.LoginPhone == phone, ct))
            return FieldError(nameof(request.Phone), PhoneTaken);

        var therapist = new Therapist
        {
            FullName = request.FullName,
            Slug = string.Empty,
            LoginPhone = phone,
            CreatedAt = clock.GetUtcNow().UtcDateTime,
            // After everyone the admin has already put in order.
            DisplayOrder = (await db.Therapists.MaxAsync(t => (int?)t.DisplayOrder, ct) ?? 0) + 1,
        };
        therapist.PasswordHash = therapistHasher.HashPassword(therapist, request.Password);

        var error = await ApplyApplicationAsync(therapist, request, ct);
        if (error is not null) return error;
        db.Therapists.Add(therapist);

        try
        {
            await db.SaveChangesAsync(ct);
        }
        catch (DbUpdateException)
        {
            // Someone took the phone number or the profile address between the check and the save.
            return await db.Therapists.AnyAsync(t => t.LoginPhone == phone, ct)
                ? FieldError(nameof(request.Phone), PhoneTaken)
                : Problem(statusCode: StatusCodes.Status409Conflict, title: "ثبت‌نام انجام نشد. لطفاً دوباره تلاش کنید.");
        }

        var (token, expiresAt) = tokens.CreateToken(therapist);
        return StatusCode(StatusCodes.Status201Created,
            new AccountSessionDto(token, expiresAt, AccountRole.Therapist, therapist.FullName));
    }

    /// <summary>
    /// Corrects and resends a rejected application. A pending one can't be changed, so the admin always
    /// approves exactly what they checked.
    /// </summary>
    [HttpPut("application")]
    [Authorize(Roles = Roles.Therapist)]
    public async Task<ActionResult<AccountSessionDto>> Reapply(TherapistApplicationRequest request, CancellationToken ct)
    {
        var therapist = await db.FindCurrentTherapistAsync(User, ct);
        if (therapist is null) return Problem401(SessionInvalid);
        if (therapist.Approval != TherapistApproval.Rejected)
            return Problem(statusCode: StatusCodes.Status409Conflict, title: "درخواست شما رد نشده است و نیازی به ارسال دوباره ندارد.");

        var error = await ApplyApplicationAsync(therapist, request, ct);
        if (error is not null) return error;

        try
        {
            await db.SaveChangesAsync(ct);
        }
        catch (DbUpdateException)
        {
            return Problem(statusCode: StatusCodes.Status409Conflict, title: "ارسال انجام نشد. لطفاً دوباره تلاش کنید.");
        }

        // A fresh token so a corrected name shows in the panel too.
        var (token, expiresAt) = tokens.CreateToken(therapist);
        return new AccountSessionDto(token, expiresAt, AccountRole.Therapist, therapist.FullName);
    }

    [HttpPost("login")]
    [EnableRateLimiting("login")]
    public async Task<ActionResult<AccountSessionDto>> Login(AccountLoginRequest request, CancellationToken ct)
    {
        var phone = BookingService.NormalizeMobile(request.Phone);
        if (phone is null) return Problem401(BadCredentials);

        if (request.Role == AccountRole.Therapist)
        {
            var therapist = await db.Therapists.SingleOrDefaultAsync(t => t.LoginPhone == phone, ct);
            if (therapist?.PasswordHash is null) return Problem401(BadCredentials);

            var result = therapistHasher.VerifyHashedPassword(therapist, therapist.PasswordHash, request.Password);
            if (result == PasswordVerificationResult.Failed) return Problem401(BadCredentials);
            if (result == PasswordVerificationResult.SuccessRehashNeeded)
            {
                therapist.PasswordHash = therapistHasher.HashPassword(therapist, request.Password);
                await db.SaveChangesAsync(ct);
            }

            var (token, expiresAt) = tokens.CreateToken(therapist);
            return new AccountSessionDto(token, expiresAt, AccountRole.Therapist, therapist.FullName);
        }
        else
        {
            var client = await db.Clients.SingleOrDefaultAsync(c => c.Phone == phone, ct);
            if (client is null) return Problem401(BadCredentials);

            var result = clientHasher.VerifyHashedPassword(client, client.PasswordHash, request.Password);
            if (result == PasswordVerificationResult.Failed) return Problem401(BadCredentials);
            if (result == PasswordVerificationResult.SuccessRehashNeeded)
                client.PasswordHash = clientHasher.HashPassword(client, request.Password);

            client.LastLoginAt = clock.GetUtcNow().UtcDateTime;
            await db.SaveChangesAsync(ct);

            var (token, expiresAt) = tokens.CreateToken(client);
            return new AccountSessionDto(token, expiresAt, AccountRole.Client, client.FullName);
        }
    }

    [HttpGet("me")]
    [Authorize(Roles = $"{Roles.Client},{Roles.Therapist}")]
    public async Task<ActionResult<AccountProfileDto>> Me(CancellationToken ct)
    {
        if (User.IsInRole(Roles.Therapist))
        {
            var therapist = await db.FindCurrentTherapistAsync(User, ct);
            return therapist is null
                ? Problem401(SessionInvalid)
                : new AccountProfileDto(AccountRole.Therapist, therapist.Id, therapist.FullName, therapist.LoginPhone!, therapist.CreatedAt, null);
        }

        var client = await db.FindCurrentClientAsync(User, ct);
        return client is null
            ? Problem401(SessionInvalid)
            : new AccountProfileDto(AccountRole.Client, client.Id, client.FullName, client.Phone, client.CreatedAt, client.TranscriptionConsent);
    }

    /// <summary>Clients can change their name. A therapist's name is their public profile, managed by the admin.</summary>
    [HttpPut("profile")]
    [Authorize(Roles = Roles.Client)]
    public async Task<ActionResult<AccountSessionDto>> UpdateProfile(UpdateProfileRequest request, CancellationToken ct)
    {
        var client = await db.FindCurrentClientAsync(User, ct);
        if (client is null) return Problem401(SessionInvalid);

        client.FullName = TextHelpers.NormalizePersian(request.FullName.Trim());
        await db.SaveChangesAsync(ct);

        // A fresh token so the name shown in the header updates too.
        var (token, expiresAt) = tokens.CreateToken(client);
        return new AccountSessionDto(token, expiresAt, AccountRole.Client, client.FullName);
    }

    /// <summary>Clients can give or withdraw consent to session transcription at any time; it applies to later sessions.</summary>
    [HttpPut("consent")]
    [Authorize(Roles = Roles.Client)]
    public async Task<IActionResult> UpdateConsent(ConsentRequest request, CancellationToken ct)
    {
        var client = await db.FindCurrentClientAsync(User, ct);
        if (client is null) return Problem401(SessionInvalid);

        if (client.TranscriptionConsent != request.TranscriptionConsent)
        {
            client.TranscriptionConsent = request.TranscriptionConsent;
            client.TranscriptionConsentAt = request.TranscriptionConsent ? clock.GetUtcNow().UtcDateTime : null;
            await db.SaveChangesAsync(ct);
        }
        return NoContent();
    }

    [HttpPut("password")]
    [Authorize(Roles = $"{Roles.Client},{Roles.Therapist}")]
    public async Task<IActionResult> ChangePassword(ChangePasswordRequest request, CancellationToken ct)
    {
        const string wrongPassword = "رمز عبور فعلی اشتباه است.";

        if (User.IsInRole(Roles.Therapist))
        {
            var therapist = await db.FindCurrentTherapistAsync(User, ct);
            if (therapist?.PasswordHash is null) return Problem401(SessionInvalid);
            if (therapistHasher.VerifyHashedPassword(therapist, therapist.PasswordHash, request.CurrentPassword) == PasswordVerificationResult.Failed)
                return FieldError(nameof(request.CurrentPassword), wrongPassword);
            therapist.PasswordHash = therapistHasher.HashPassword(therapist, request.NewPassword);
        }
        else
        {
            var client = await db.FindCurrentClientAsync(User, ct);
            if (client is null) return Problem401(SessionInvalid);
            if (clientHasher.VerifyHashedPassword(client, client.PasswordHash, request.CurrentPassword) == PasswordVerificationResult.Failed)
                return FieldError(nameof(request.CurrentPassword), wrongPassword);
            client.PasswordHash = clientHasher.HashPassword(client, request.NewPassword);
        }

        await db.SaveChangesAsync(ct);
        return NoContent();
    }

    /// <summary>Fills in the checked details and puts the therapist in the admin's queue.</summary>
    private async Task<ActionResult?> ApplyApplicationAsync(Therapist therapist, TherapistApplicationRequest request, CancellationToken ct)
    {
        var fullName = TextHelpers.NormalizePersian(request.FullName.Trim());
        var slug = TextHelpers.Slugify(fullName);
        if (slug.Length == 0) return FieldError(nameof(request.FullName), "نام خود را با حروف بنویسید.");

        // Two therapists can share a name; the second one gets «-2» in their address.
        var taken = await db.Therapists.Where(t => t.Id != therapist.Id && t.Slug.StartsWith(slug)).Select(t => t.Slug).ToListAsync(ct);
        var free = slug;
        for (var n = 2; taken.Contains(free); n++) free = $"{slug}-{n}";

        therapist.FullName = fullName;
        therapist.Slug = free;
        therapist.Title = TextHelpers.NormalizePersian(request.Title.Trim());
        therapist.License = request.License.Trim();
        therapist.IsActive = false;
        therapist.Approval = TherapistApproval.Pending;
        therapist.RejectionReason = null;
        therapist.UpdatedAt = clock.GetUtcNow().UtcDateTime;
        return null;
    }

    private ObjectResult Problem401(string title) =>
        Problem(statusCode: StatusCodes.Status401Unauthorized, title: title);

    private ActionResult FieldError(string field, string message)
    {
        ModelState.AddModelError(field, message);
        return ValidationProblem(ModelState);
    }
}
