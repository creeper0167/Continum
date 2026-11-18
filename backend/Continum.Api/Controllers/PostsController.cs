using Continum.Api.Contracts;
using Continum.Api.Data;
using Continum.Api.Services;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace Continum.Api.Controllers;

/// <summary>Public, read-only blog endpoints. Only published posts are visible.</summary>
[ApiController]
[Route("api/posts")]
public class PostsController(AppDbContext db) : ControllerBase
{
    [HttpGet]
    public async Task<PagedResult<PostSummaryDto>> List(
        [FromQuery] int page = 1,
        [FromQuery] int pageSize = 9,
        [FromQuery] string? tag = null,
        [FromQuery] string? q = null,
        CancellationToken ct = default)
    {
        page = Math.Max(1, page);
        pageSize = Math.Clamp(pageSize, 1, 50);

        var query = db.Posts.AsNoTracking().Where(p => p.IsPublished);

        if (!string.IsNullOrWhiteSpace(tag))
        {
            var normalizedTag = TextHelpers.NormalizePersian(tag.Trim());
            query = query.Where(p => p.Tags.Contains(normalizedTag));
        }

        if (!string.IsNullOrWhiteSpace(q))
        {
            var term = TextHelpers.NormalizePersian(q.Trim());
            query = query.Where(p => p.Title.Contains(term) || p.Excerpt.Contains(term) || p.Content.Contains(term));
        }

        var total = await query.CountAsync(ct);
        var posts = await query
            .OrderByDescending(p => p.PublishedAt)
            .Skip((page - 1) * pageSize)
            .Take(pageSize)
            .ToListAsync(ct);

        return new PagedResult<PostSummaryDto>(posts.Select(PostSummaryDto.From).ToList(), page, pageSize, total);
    }

    [HttpGet("{slug}")]
    public async Task<ActionResult<PostDetailDto>> GetBySlug(string slug, CancellationToken ct)
    {
        var post = await db.Posts.AsNoTracking()
            .SingleOrDefaultAsync(p => p.Slug == slug && p.IsPublished, ct);

        return post is null
            ? Problem(statusCode: StatusCodes.Status404NotFound, title: "نوشته پیدا نشد.")
            : PostDetailDto.From(post);
    }

    /// <summary>Latest published slugs, used by the frontend to prerender post pages.</summary>
    [HttpGet("slugs")]
    public async Task<IReadOnlyList<string>> Slugs([FromQuery] int take = 50, CancellationToken ct = default) =>
        await db.Posts.AsNoTracking()
            .Where(p => p.IsPublished)
            .OrderByDescending(p => p.PublishedAt)
            .Take(Math.Clamp(take, 1, 500))
            .Select(p => p.Slug)
            .ToListAsync(ct);

    [HttpGet("tags")]
    public async Task<IReadOnlyList<TagCountDto>> Tags(CancellationToken ct)
    {
        var tagLists = await db.Posts.AsNoTracking()
            .Where(p => p.IsPublished)
            .Select(p => p.Tags)
            .ToListAsync(ct);

        return tagLists
            .SelectMany(t => t)
            .GroupBy(t => t)
            .Select(g => new TagCountDto(g.Key, g.Count()))
            .OrderByDescending(t => t.Count)
            .ThenBy(t => t.Name)
            .ToList();
    }
}
