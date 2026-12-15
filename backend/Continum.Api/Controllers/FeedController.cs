using Continum.Api.Contracts;
using Continum.Api.Data;
using Continum.Api.Models;
using Continum.Api.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace Continum.Api.Controllers;

/// <summary>
/// The social feed. Therapists write posts and comments; clients and therapists read and like.
/// Posts and comments of deactivated therapists are hidden.
/// </summary>
[ApiController]
[Route("api/feed")]
[Authorize(Roles = $"{Roles.Client},{Roles.Therapist}")]
public class FeedController(AppDbContext db, TimeProvider clock) : ControllerBase
{
    private const string NotPublic = "پروفایل شما هنوز فعال نیست. برای انتشار مطلب با مدیر سایت تماس بگیرید.";

    private IQueryable<FeedPost> VisiblePosts => db.FeedPosts.AsNoTracking().Where(p => p.Therapist!.IsActive);

    /// <summary>Newest posts, optionally only from followed therapists, one therapist or one hashtag.</summary>
    [HttpGet]
    public async Task<ActionResult<FeedPageDto>> List(
        [FromQuery] bool following = false,
        [FromQuery] string? therapist = null,
        [FromQuery] string? tag = null,
        [FromQuery] int? before = null,
        [FromQuery] int take = 10,
        CancellationToken ct = default)
    {
        var viewer = await db.FindViewerAsync(User, ct);
        if (viewer is null) return SessionInvalid();

        take = Math.Clamp(take, 1, 30);
        var query = VisiblePosts;

        if (following)
        {
            var followed = db.TherapistFollows.By(viewer).Select(f => f.TherapistId);
            var me = viewer.TherapistId;
            query = query.Where(p => followed.Contains(p.TherapistId) || p.TherapistId == me);
        }
        if (!string.IsNullOrWhiteSpace(therapist))
            query = query.Where(p => p.Therapist!.Slug == therapist);
        if (!string.IsNullOrWhiteSpace(tag))
        {
            var normalized = TextHelpers.NormalizePersian(tag).Trim().TrimStart('#');
            query = query.Where(p => p.Tags.Contains(normalized));
        }
        if (before is not null)
            query = query.Where(p => p.Id < before);

        // One extra row tells whether there is another page.
        var items = await query.OrderByDescending(p => p.Id).Take(take + 1).Select(Feed.ToDto(db, viewer)).ToListAsync(ct);
        var hasMore = items.Count > take;
        if (hasMore) items.RemoveAt(take);
        return new FeedPageDto(items, hasMore ? items[^1].Id : null);
    }

    [HttpGet("{id:int}")]
    public async Task<ActionResult<FeedPostDetailDto>> Get(int id, CancellationToken ct)
    {
        var viewer = await db.FindViewerAsync(User, ct);
        if (viewer is null) return SessionInvalid();

        var post = await VisiblePosts.Where(p => p.Id == id).Select(Feed.ToDto(db, viewer)).SingleOrDefaultAsync(ct);
        if (post is null) return PostNotFound();

        var comments = await db.FeedComments.AsNoTracking()
            .Where(c => c.FeedPostId == id && c.Therapist!.IsActive)
            .Include(c => c.Therapist)
            .OrderBy(c => c.Id)
            .Take(300)
            .ToListAsync(ct);
        return new FeedPostDetailDto(post, comments.Select(c => CommentDto(c, viewer, post.Mine)).ToList(),
            viewer.Therapist?.IsActive ?? false);
    }

    /// <summary>The viewer's card, therapists to follow and popular hashtags.</summary>
    [HttpGet("sidebar")]
    public async Task<ActionResult<FeedSidebarDto>> Sidebar(CancellationToken ct)
    {
        var viewer = await db.FindViewerAsync(User, ct);
        if (viewer is null) return SessionInvalid();

        var followed = db.TherapistFollows.By(viewer).Select(f => f.TherapistId);
        var myId = viewer.TherapistId;

        var suggestions = await db.Therapists.AsNoTracking()
            .Where(t => t.IsActive && t.Id != myId && !followed.Contains(t.Id))
            .Select(t => new { Therapist = t, Followers = db.TherapistFollows.Count(f => f.TherapistId == t.Id) })
            .OrderByDescending(x => x.Followers).ThenBy(x => x.Therapist.DisplayOrder).ThenBy(x => x.Therapist.Id)
            .Take(5)
            .ToListAsync(ct);

        var recentTags = await VisiblePosts.OrderByDescending(p => p.Id).Take(200).Select(p => p.Tags).ToListAsync(ct);
        var topics = recentTags.SelectMany(t => t)
            .GroupBy(t => t)
            .Select(g => new TagCountDto(g.Key, g.Count()))
            .OrderByDescending(t => t.Count).ThenBy(t => t.Name)
            .Take(10)
            .ToList();

        var followingCount = await db.TherapistFollows.By(viewer).CountAsync(f => f.Therapist!.IsActive, ct);
        var me = viewer.Therapist is { } self
            ? new FeedMeDto(self.FullName, Feed.AuthorOf(self), followingCount,
                await db.TherapistFollows.CountAsync(f => f.TherapistId == self.Id, ct),
                await db.FeedPosts.CountAsync(p => p.TherapistId == self.Id, ct),
                self.IsActive, self.Approval)
            : new FeedMeDto(viewer.Client!.FullName, null, followingCount, null, null, false, null);

        return new FeedSidebarDto(
            me,
            suggestions.Select(x => new FeedSuggestionDto(Feed.AuthorOf(x.Therapist), x.Therapist.Specialties, x.Followers)).ToList(),
            topics);
    }

    // ---- Posts ----

    /// <summary>Images are uploaded first through POST api/therapist/profile/photo.</summary>
    [HttpPost]
    [Authorize(Roles = Roles.Therapist)]
    public async Task<ActionResult<FeedPostDto>> Create(CreateFeedPostRequest request, CancellationToken ct)
    {
        var me = await db.FindCurrentTherapistAsync(User, ct);
        if (me is null) return SessionInvalid();
        if (!me.IsActive) return NotActive();

        var text = request.Text?.Trim() ?? string.Empty;
        var images = (request.Images ?? []).Distinct().ToList();
        if (text.Length == 0 && images.Count == 0)
            return FieldError(nameof(request.Text), "متنی بنویسید یا تصویری اضافه کنید.");
        if (images.Count > Feed.MaxImages)
            return FieldError(nameof(request.Images), "حداکثر ۴ تصویر برای هر پست مجاز است.");
        if (!images.All(Feed.IsUploadedImage))
            return FieldError(nameof(request.Images), "تصویر را از همین صفحه بارگذاری کنید.");

        var post = new FeedPost
        {
            TherapistId = me.Id,
            Text = text,
            Images = images,
            Tags = Feed.ParseTags(text),
            CreatedAt = clock.GetUtcNow().UtcDateTime,
        };
        db.FeedPosts.Add(post);
        await db.SaveChangesAsync(ct);

        return StatusCode(StatusCodes.Status201Created, new FeedPostDto(
            post.Id, post.Text, post.Images, post.Tags, post.CreatedAt, Feed.AuthorOf(me), 0, 0, false, false, true));
    }

    [HttpDelete("{id:int}")]
    [Authorize(Roles = Roles.Therapist)]
    public async Task<IActionResult> Delete(int id, CancellationToken ct)
    {
        var me = await db.FindCurrentTherapistAsync(User, ct);
        if (me is null) return SessionInvalid();

        // Likes and comments go with it (cascade).
        var deleted = await db.FeedPosts.Where(p => p.Id == id && p.TherapistId == me.Id).ExecuteDeleteAsync(ct);
        return deleted == 0 ? PostNotFound() : NoContent();
    }

    // ---- Likes ----

    [HttpPut("{id:int}/like")]
    public async Task<IActionResult> Like(int id, CancellationToken ct)
    {
        var viewer = await db.FindViewerAsync(User, ct);
        if (viewer is null) return SessionInvalid();
        if (!await VisiblePosts.AnyAsync(p => p.Id == id, ct)) return PostNotFound();

        var (therapistId, clientId) = (viewer.TherapistId, viewer.ClientId);
        if (!await db.FeedLikes.AnyAsync(l => l.FeedPostId == id && l.TherapistId == therapistId && l.ClientId == clientId, ct))
        {
            db.FeedLikes.Add(new FeedLike
            {
                FeedPostId = id, TherapistId = therapistId, ClientId = clientId, CreatedAt = clock.GetUtcNow().UtcDateTime,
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

    [HttpDelete("{id:int}/like")]
    public async Task<IActionResult> Unlike(int id, CancellationToken ct)
    {
        var viewer = await db.FindViewerAsync(User, ct);
        if (viewer is null) return SessionInvalid();

        var (therapistId, clientId) = (viewer.TherapistId, viewer.ClientId);
        await db.FeedLikes
            .Where(l => l.FeedPostId == id && l.TherapistId == therapistId && l.ClientId == clientId)
            .ExecuteDeleteAsync(ct);
        return NoContent();
    }

    // ---- Comments ----

    [HttpPost("{id:int}/comments")]
    [Authorize(Roles = Roles.Therapist)]
    public async Task<ActionResult<FeedCommentDto>> AddComment(int id, CreateFeedCommentRequest request, CancellationToken ct)
    {
        var me = await db.FindCurrentTherapistAsync(User, ct);
        if (me is null) return SessionInvalid();
        if (!me.IsActive) return NotActive();
        if (!await VisiblePosts.AnyAsync(p => p.Id == id, ct)) return PostNotFound();

        var comment = new FeedComment
        {
            FeedPostId = id,
            TherapistId = me.Id,
            Therapist = me,
            Text = request.Text.Trim(),
            CreatedAt = clock.GetUtcNow().UtcDateTime,
        };
        db.FeedComments.Add(comment);
        await db.SaveChangesAsync(ct);
        return StatusCode(StatusCodes.Status201Created, CommentDto(comment, new Viewer(me, null), false));
    }

    /// <summary>Therapists remove their own comments, and any comment under their own posts.</summary>
    [HttpDelete("comments/{id:int}")]
    [Authorize(Roles = Roles.Therapist)]
    public async Task<IActionResult> DeleteComment(int id, CancellationToken ct)
    {
        var me = await db.FindCurrentTherapistAsync(User, ct);
        if (me is null) return SessionInvalid();

        var deleted = await db.FeedComments
            .Where(c => c.Id == id && (c.TherapistId == me.Id || db.FeedPosts.Any(p => p.Id == c.FeedPostId && p.TherapistId == me.Id)))
            .ExecuteDeleteAsync(ct);
        return deleted == 0
            ? Problem(statusCode: StatusCodes.Status404NotFound, title: "دیدگاه پیدا نشد.")
            : NoContent();
    }

    private static FeedCommentDto CommentDto(FeedComment c, Viewer viewer, bool ownPost) =>
        new(c.Id, c.Text, c.CreatedAt, Feed.AuthorOf(c.Therapist!), ownPost || c.TherapistId == viewer.TherapistId);

    private ObjectResult SessionInvalid() =>
        Problem(statusCode: StatusCodes.Status401Unauthorized, title: "نشست شما معتبر نیست. دوباره وارد شوید.");

    private ObjectResult PostNotFound() =>
        Problem(statusCode: StatusCodes.Status404NotFound, title: "پست پیدا نشد.");

    private ObjectResult NotActive() => Problem(statusCode: StatusCodes.Status409Conflict, title: NotPublic);

    private ActionResult FieldError(string field, string message)
    {
        ModelState.AddModelError(field, message);
        return ValidationProblem(ModelState);
    }
}
