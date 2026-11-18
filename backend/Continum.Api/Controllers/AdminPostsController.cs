using Continum.Api.Contracts;
using Continum.Api.Data;
using Continum.Api.Models;
using Continum.Api.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace Continum.Api.Controllers;

[ApiController]
[Route("api/admin/posts")]
[Authorize(Roles = "Admin")]
public class AdminPostsController(AppDbContext db, TimeProvider clock) : ControllerBase
{
    [HttpGet]
    public async Task<PagedResult<AdminPostListItemDto>> List(
        [FromQuery] int page = 1,
        [FromQuery] int pageSize = 20,
        [FromQuery] string? q = null,
        [FromQuery] string? status = null,
        CancellationToken ct = default)
    {
        page = Math.Max(1, page);
        pageSize = Math.Clamp(pageSize, 1, 100);

        var query = db.Posts.AsNoTracking();

        query = status switch
        {
            "published" => query.Where(p => p.IsPublished),
            "draft" => query.Where(p => !p.IsPublished),
            _ => query,
        };

        if (!string.IsNullOrWhiteSpace(q))
        {
            var term = TextHelpers.NormalizePersian(q.Trim());
            query = query.Where(p => p.Title.Contains(term) || p.Slug.Contains(term));
        }

        var total = await query.CountAsync(ct);
        var posts = await query
            .OrderByDescending(p => p.UpdatedAt)
            .Skip((page - 1) * pageSize)
            .Take(pageSize)
            .ToListAsync(ct);

        return new PagedResult<AdminPostListItemDto>(
            posts.Select(AdminPostListItemDto.From).ToList(), page, pageSize, total);
    }

    [HttpGet("{id:int}")]
    public async Task<ActionResult<AdminPostDto>> Get(int id, CancellationToken ct)
    {
        var post = await db.Posts.AsNoTracking().SingleOrDefaultAsync(p => p.Id == id, ct);
        return post is null ? NotFoundProblem() : AdminPostDto.From(post);
    }

    [HttpPost]
    public async Task<ActionResult<AdminPostDto>> Create(SavePostRequest request, CancellationToken ct)
    {
        var now = clock.GetUtcNow().UtcDateTime;
        var post = new Post
        {
            Title = request.Title.Trim(),
            Slug = string.Empty,
            CreatedAt = now,
        };

        var error = await ApplyAsync(post, request, now, ct);
        if (error is not null)
        {
            return error;
        }

        db.Posts.Add(post);
        await db.SaveChangesAsync(ct);

        return CreatedAtAction(nameof(Get), new { id = post.Id }, AdminPostDto.From(post));
    }

    [HttpPut("{id:int}")]
    public async Task<ActionResult<AdminPostDto>> Update(int id, SavePostRequest request, CancellationToken ct)
    {
        var post = await db.Posts.SingleOrDefaultAsync(p => p.Id == id, ct);
        if (post is null)
        {
            return NotFoundProblem();
        }

        var error = await ApplyAsync(post, request, clock.GetUtcNow().UtcDateTime, ct);
        if (error is not null)
        {
            return error;
        }

        await db.SaveChangesAsync(ct);
        return AdminPostDto.From(post);
    }

    [HttpDelete("{id:int}")]
    public async Task<IActionResult> Delete(int id, CancellationToken ct)
    {
        var deleted = await db.Posts.Where(p => p.Id == id).ExecuteDeleteAsync(ct);
        return deleted == 0 ? NotFoundProblem() : NoContent();
    }

    private async Task<ActionResult?> ApplyAsync(Post post, SavePostRequest request, DateTime now, CancellationToken ct)
    {
        var title = TextHelpers.NormalizePersian(request.Title.Trim());
        var slug = TextHelpers.Slugify(string.IsNullOrWhiteSpace(request.Slug) ? title : request.Slug);
        if (slug.Length == 0)
        {
            return ValidationProblemFor(nameof(SavePostRequest.Slug), "نامک معتبر نیست.");
        }

        var slugTaken = await db.Posts.AnyAsync(p => p.Slug == slug && p.Id != post.Id, ct);
        if (slugTaken)
        {
            return ValidationProblemFor(nameof(SavePostRequest.Slug), "این نامک قبلاً برای نوشته دیگری استفاده شده است.");
        }

        var content = request.Content.Trim();

        post.Title = title;
        post.Slug = slug;
        post.Content = content;
        post.Excerpt = string.IsNullOrWhiteSpace(request.Excerpt)
            ? TextHelpers.BuildExcerpt(content)
            : request.Excerpt.Trim();
        post.CoverImageUrl = string.IsNullOrWhiteSpace(request.CoverImageUrl) ? null : request.CoverImageUrl.Trim();
        post.Tags = TextHelpers.NormalizeTags(request.Tags);
        post.AuthorName = string.IsNullOrWhiteSpace(request.AuthorName)
            ? User.FindFirst("name")?.Value ?? string.Empty
            : request.AuthorName.Trim();
        post.ReadingTimeMinutes = TextHelpers.EstimateReadingMinutes(content);
        post.UpdatedAt = now;

        if (request.IsPublished && !post.IsPublished)
        {
            // Keep the original publish date when a post is unpublished and republished.
            post.PublishedAt ??= now;
        }

        post.IsPublished = request.IsPublished;
        return null;
    }

    private ObjectResult NotFoundProblem() =>
        Problem(statusCode: StatusCodes.Status404NotFound, title: "نوشته پیدا نشد.");

    private ActionResult ValidationProblemFor(string field, string message)
    {
        ModelState.AddModelError(field, message);
        return ValidationProblem(ModelState);
    }
}
