using System.Text.Json;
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
/// Video rooms for online sessions. Only the booked client and the session's therapist get a room token,
/// and only while the session window is open.
/// </summary>
[ApiController]
[Route("api/sessions")]
[Authorize(Roles = $"{Roles.Client},{Roles.Therapist}")]
public class VideoSessionsController(
    AppDbContext db,
    BookingService booking,
    LiveKitTokens tokens,
    IOptions<VideoOptions> options,
    IOptions<TranscriptionOptions> transcription) : ControllerBase
{
    private readonly VideoOptions _options = options.Value;

    [HttpGet("{id:int}")]
    public async Task<ActionResult<VideoSessionInfoDto>> Info(int id, CancellationToken ct)
    {
        var (appointment, role) = await FindOwnAsync(id, ct);
        if (appointment is null) return NotFoundProblem();

        var now = booking.LocalNow;
        var (opens, closes) = VideoRules.Window(appointment, _options);
        return new VideoSessionInfoDto(
            appointment.Id, role, appointment.Therapist!.FullName, appointment.Therapist.Accent, appointment.Therapist.PhotoUrl,
            appointment.ClientName, appointment.StartsAt.ToString("yyyy-MM-ddTHH:mm"), appointment.DurationMinutes,
            appointment.Status, appointment.SessionType,
            (int)Math.Ceiling((opens - now).TotalSeconds), (int)Math.Floor((closes - now).TotalSeconds),
            (int)Math.Floor((appointment.StartsAt.AddMinutes(appointment.DurationMinutes) - now).TotalSeconds),
            VideoRules.Blocker(appointment, now, _options),
            transcription.Value.IsConfigured && appointment.SessionType == SessionType.Online &&
            await db.Clients.AnyAsync(c => c.Id == appointment.ClientId && c.TranscriptionConsent, ct));
    }

    [HttpPost("{id:int}/join")]
    public async Task<ActionResult<VideoJoinDto>> Join(int id, CancellationToken ct)
    {
        if (!_options.IsConfigured)
            return Problem(statusCode: StatusCodes.Status503ServiceUnavailable, title: "سرویس تماس تصویری پیکربندی نشده است.");

        var (appointment, role) = await FindOwnAsync(id, ct);
        if (appointment is null) return NotFoundProblem();

        var now = booking.LocalNow;
        var blocker = VideoRules.Blocker(appointment, now, _options);
        if (blocker is not null) return Problem(statusCode: StatusCodes.Status409Conflict, title: blocker);

        var (opens, closes) = VideoRules.Window(appointment, _options);
        if (now < opens)
            return Problem(statusCode: StatusCodes.Status409Conflict,
                title: $"اتاق جلسه {TextHelpers.ToPersianDigits(_options.JoinEarlyMinutes.ToString())} دقیقه پیش از شروع باز می‌شود.");

        var isTherapist = role == AccountRole.Therapist;
        var roleName = isTherapist ? "therapist" : "client";
        var identity = $"{roleName}-{(isTherapist ? appointment.TherapistId : appointment.ClientId)}";
        var displayName = isTherapist ? appointment.Therapist!.FullName : appointment.ClientName;
        var otherName = isTherapist ? appointment.ClientName : appointment.Therapist!.FullName;
        var room = VideoRules.RoomName(appointment.Id);

        // The token only needs to be valid when connecting; keep it short but past the scheduled end.
        var expiresUtc = DateTime.UtcNow.AddSeconds(Math.Max((closes - now).TotalSeconds, 600));
        var token = tokens.CreateJoinToken(identity, displayName, room,
            new { role = roleName, appointmentId = appointment.Id }, expiresUtc);

        return new VideoJoinDto(_options.ServerUrl, token, room, identity, displayName, otherName,
            (int)Math.Floor((closes - now).TotalSeconds));
    }

    /// <summary>The appointment if the caller is its client or therapist, and which side they are.</summary>
    private async Task<(Appointment? Appointment, AccountRole Role)> FindOwnAsync(int id, CancellationToken ct)
    {
        var appointment = await db.Appointments.AsNoTracking().Include(a => a.Therapist).SingleOrDefaultAsync(a => a.Id == id, ct);
        if (appointment is null) return (null, default);

        if (User.IsInRole(Roles.Therapist))
        {
            var therapist = await db.FindCurrentTherapistAsync(User, ct);
            return therapist is not null && appointment.TherapistId == therapist.Id
                ? (appointment, AccountRole.Therapist)
                : (null, default);
        }

        return appointment.ClientId == User.GetUserId() ? (appointment, AccountRole.Client) : (null, default);
    }

    private ObjectResult NotFoundProblem() =>
        Problem(statusCode: StatusCodes.Status404NotFound, title: "جلسه پیدا نشد.");
}

/// <summary>
/// Receives LiveKit room events and keeps an attendance log (who was in the room, and when).
/// Point LiveKit's webhook at /api/livekit/webhook; requests are verified with the API secret.
/// </summary>
[ApiController]
[Route("api/livekit/webhook")]
[AllowAnonymous]
public class LiveKitWebhookController(
    AppDbContext db, LiveKitTokens tokens, SessionRecordingTrigger recording, ILogger<LiveKitWebhookController> logger) : ControllerBase
{
    [HttpPost]
    [Consumes("application/webhook+json", "application/json")]
    public async Task<IActionResult> Receive(CancellationToken ct)
    {
        using var buffer = new MemoryStream();
        await Request.Body.CopyToAsync(buffer, ct);
        var body = buffer.ToArray();

        if (!tokens.VerifyWebhook(Request.Headers.Authorization.ToString(), body))
        {
            logger.LogWarning("Rejected a LiveKit webhook with an invalid signature.");
            return Unauthorized();
        }

        using var doc = JsonDocument.Parse(body);
        var root = doc.RootElement;
        var evt = root.TryGetProperty("event", out var e) ? e.GetString() : null;
        if (evt is not ("participant_joined" or "participant_left")) return Ok();

        var roomName = root.TryGetProperty("room", out var room) && room.TryGetProperty("name", out var n) ? n.GetString() : null;
        var identity = root.TryGetProperty("participant", out var p) && p.TryGetProperty("identity", out var i) ? i.GetString() : null;
        if (roomName is null || identity is null || !roomName.StartsWith("appointment-") ||
            !int.TryParse(roomName["appointment-".Length..], out var appointmentId))
            return Ok();

        var role = identity.StartsWith("therapist-") ? "therapist" : identity.StartsWith("client-") ? "client" : null;
        if (role is null || !await db.Appointments.AnyAsync(a => a.Id == appointmentId, ct)) return Ok();

        var at = ReadTime(root) ?? DateTime.UtcNow;
        if (evt == "participant_joined")
        {
            db.SessionAttendances.Add(new SessionAttendance { AppointmentId = appointmentId, Role = role, JoinedAt = at });
        }
        else
        {
            var open = await db.SessionAttendances
                .Where(x => x.AppointmentId == appointmentId && x.Role == role && x.LeftAt == null)
                .OrderByDescending(x => x.JoinedAt)
                .FirstOrDefaultAsync(ct);
            if (open is not null) open.LeftAt = at;
        }

        await db.SaveChangesAsync(ct);

        if (evt == "participant_joined" && role == "client")
            await recording.OnClientJoinedAsync(appointmentId, ct);

        return Ok();
    }

    /// <summary>Event time from "createdAt" (Unix seconds, sent as a number or a string).</summary>
    private static DateTime? ReadTime(JsonElement root)
    {
        if (!root.TryGetProperty("createdAt", out var c)) return null;
        long seconds = c.ValueKind switch
        {
            JsonValueKind.Number => c.GetInt64(),
            JsonValueKind.String when long.TryParse(c.GetString(), out var s) => s,
            _ => 0,
        };
        return seconds > 0 ? DateTimeOffset.FromUnixTimeSeconds(seconds).UtcDateTime : null;
    }
}
