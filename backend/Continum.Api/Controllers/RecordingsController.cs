using System.Globalization;
using System.Security.Cryptography;
using System.Text;
using Continum.Api.Data;
using Continum.Api.Models;
using Continum.Api.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Options;

namespace Continum.Api.Controllers;

/// <summary>
/// Called only by the recorder service (shared X-Recorder-Key): uploads of audio chunks and the end of a recording.
/// </summary>
[ApiController]
[Route("api/internal/recordings")]
[AllowAnonymous]
public class RecordingsController(
    AppDbContext db, IOptions<TranscriptionOptions> options, IWebHostEnvironment env, ILogger<RecordingsController> logger) : ControllerBase
{
    private readonly TranscriptionOptions _options = options.Value;

    /// <summary>One speaker's audio chunk (16 kHz mono WAV) and when it started.</summary>
    [HttpPost]
    [RequestSizeLimit(300_000_000)]
    [RequestFormLimits(MultipartBodyLengthLimit = 300_000_000)]
    public async Task<IActionResult> Upload(
        [FromForm] int appointmentId, [FromForm] string role, [FromForm] long startedAtMs, [FromForm] double durationSeconds,
        IFormFile file, CancellationToken ct)
    {
        if (!Authorized()) return Unauthorized();
        if (role is not ("client" or "therapist") || file.Length == 0) return BadRequest();
        if (!await db.SessionTranscripts.AnyAsync(t => t.AppointmentId == appointmentId, ct)) return NotFound();

        var folder = Path.Combine(StorageRoot(), appointmentId.ToString(CultureInfo.InvariantCulture));
        Directory.CreateDirectory(folder);
        var path = Path.Combine(folder, $"{role}-{startedAtMs}-{Guid.NewGuid():N}.wav");
        await using (var stream = System.IO.File.Create(path))
        {
            await file.CopyToAsync(stream, ct);
        }

        db.SessionRecordings.Add(new SessionRecording
        {
            AppointmentId = appointmentId,
            Role = role,
            StartedAt = DateTimeOffset.FromUnixTimeMilliseconds(startedAtMs).UtcDateTime,
            DurationSeconds = durationSeconds,
            FilePath = path,
            Status = RecordingStatus.Pending,
            CreatedAt = DateTime.UtcNow,
        });
        await db.SaveChangesAsync(ct);
        logger.LogInformation("Stored {Role} audio for appointment {Id} ({Seconds:F0}s).", role, appointmentId, durationSeconds);
        return NoContent();
    }

    /// <summary>The recorder left the room: transcribe what's left and mark the transcript ready.</summary>
    [HttpPost("{appointmentId:int}/complete")]
    public async Task<IActionResult> Complete(int appointmentId, CancellationToken ct)
    {
        if (!Authorized()) return Unauthorized();
        var transcript = await db.SessionTranscripts.SingleOrDefaultAsync(t => t.AppointmentId == appointmentId, ct);
        if (transcript is null) return NotFound();

        if (transcript.Status == TranscriptStatus.Recording) transcript.Status = TranscriptStatus.Processing;
        await db.SaveChangesAsync(ct);
        return NoContent();
    }

    private string StorageRoot() =>
        Path.IsPathRooted(_options.StoragePath) ? _options.StoragePath : Path.Combine(env.ContentRootPath, _options.StoragePath);

    private bool Authorized()
    {
        var given = Request.Headers["X-Recorder-Key"].ToString();
        return _options.IsConfigured &&
               CryptographicOperations.FixedTimeEquals(Encoding.UTF8.GetBytes(given), Encoding.UTF8.GetBytes(_options.RecorderKey));
    }
}
