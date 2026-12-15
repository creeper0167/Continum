using Continum.Api.Contracts;
using Continum.Api.Data;
using Continum.Api.Models;
using Continum.Api.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace Continum.Api.Controllers;

/// <summary>Following therapists. Therapists follow each other; clients follow therapists.</summary>
[ApiController]
[Authorize(Roles = $"{Roles.Client},{Roles.Therapist}")]
public class FollowsController(AppDbContext db, TimeProvider clock) : ControllerBase
{
    /// <summary>Who the viewer follows and, for therapists, who follows them.</summary>
    [HttpGet("api/follows")]
    public async Task<ActionResult<ConnectionsDto>> Connections(CancellationToken ct)
    {
        var viewer = await db.FindViewerAsync(User, ct);
        if (viewer is null) return SessionInvalid();

        var following = await db.TherapistFollows.AsNoTracking().By(viewer)
            .Where(f => f.Therapist!.IsActive)
            .OrderByDescending(f => f.Id)
            .Select(f => f.Therapist!)
            .ToListAsync(ct);
        var followingIds = following.Select(t => t.Id).ToHashSet();

        List<Therapist> followers = [];
        var clientFollowers = 0;
        if (viewer.TherapistId is { } myId)
        {
            followers = await db.TherapistFollows.AsNoTracking()
                .Where(f => f.TherapistId == myId && f.FollowerTherapist!.IsActive)
                .OrderByDescending(f => f.Id)
                .Select(f => f.FollowerTherapist!)
                .ToListAsync(ct);
            clientFollowers = await db.TherapistFollows.CountAsync(f => f.TherapistId == myId && f.FollowerClientId != null, ct);
        }

        return new ConnectionsDto(
            following.Select(t => new ConnectionDto(Feed.AuthorOf(t), true)).ToList(),
            followers.Select(t => new ConnectionDto(Feed.AuthorOf(t), followingIds.Contains(t.Id))).ToList(),
            clientFollowers);
    }

    [HttpPut("api/follows/{therapistId:int}")]
    public async Task<IActionResult> Follow(int therapistId, CancellationToken ct)
    {
        var viewer = await db.FindViewerAsync(User, ct);
        if (viewer is null) return SessionInvalid();
        if (viewer.TherapistId == therapistId)
            return Problem(statusCode: StatusCodes.Status400BadRequest, title: "نمی‌توانید خودتان را دنبال کنید.");
        if (!await db.Therapists.AnyAsync(t => t.Id == therapistId && t.IsActive, ct)) return NotFoundProblem();

        if (!await db.TherapistFollows.By(viewer).AnyAsync(f => f.TherapistId == therapistId, ct))
        {
            db.TherapistFollows.Add(new TherapistFollow
            {
                TherapistId = therapistId,
                FollowerTherapistId = viewer.TherapistId,
                FollowerClientId = viewer.ClientId,
                CreatedAt = clock.GetUtcNow().UtcDateTime,
            });
            try
            {
                await db.SaveChangesAsync(ct);
            }
            catch (DbUpdateException)
            {
                // A second click raced past the check; the unique index kept one row.
            }
        }
        return NoContent();
    }

    [HttpDelete("api/follows/{therapistId:int}")]
    public async Task<IActionResult> Unfollow(int therapistId, CancellationToken ct)
    {
        var viewer = await db.FindViewerAsync(User, ct);
        if (viewer is null) return SessionInvalid();

        await db.TherapistFollows.By(viewer).Where(f => f.TherapistId == therapistId).ExecuteDeleteAsync(ct);
        return NoContent();
    }

    /// <summary>Public counts for a profile, plus the viewer's relation to it when signed in.</summary>
    [HttpGet("api/therapists/{slug}/social")]
    [AllowAnonymous]
    public async Task<ActionResult<TherapistSocialDto>> Social(string slug, CancellationToken ct)
    {
        var id = await db.Therapists.Where(t => t.Slug == slug && t.IsActive).Select(t => (int?)t.Id).SingleOrDefaultAsync(ct);
        if (id is null) return NotFoundProblem();

        var viewer = await db.FindViewerAsync(User, ct);
        return new TherapistSocialDto(
            await db.TherapistFollows.CountAsync(f => f.TherapistId == id, ct),
            await db.TherapistFollows.CountAsync(f => f.FollowerTherapistId == id && f.Therapist!.IsActive, ct),
            await db.FeedPosts.CountAsync(p => p.TherapistId == id, ct),
            viewer is not null && await db.TherapistFollows.By(viewer).AnyAsync(f => f.TherapistId == id, ct),
            viewer?.TherapistId == id);
    }

    private ObjectResult SessionInvalid() =>
        Problem(statusCode: StatusCodes.Status401Unauthorized, title: "نشست شما معتبر نیست. دوباره وارد شوید.");

    private ObjectResult NotFoundProblem() =>
        Problem(statusCode: StatusCodes.Status404NotFound, title: "درمانگر پیدا نشد.");
}
