using Continum.Api.Contracts;
using Continum.Api.Data;
using Continum.Api.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace Continum.Api.Controllers;

/// <summary>Moderation: the admin sees every post with its comments and can remove either.</summary>
[ApiController]
[Route("api/admin/feed")]
[Authorize(Roles = Roles.Admin)]
public class AdminFeedController(AppDbContext db) : ControllerBase
{
    [HttpGet]
    public async Task<PagedResult<AdminFeedPostDto>> List([FromQuery] int page = 1, CancellationToken ct = default)
    {
        const int pageSize = 20;
        page = Math.Max(1, page);

        var total = await db.FeedPosts.CountAsync(ct);
        var posts = await db.FeedPosts.AsNoTracking()
            .OrderByDescending(p => p.Id)
            .Skip((page - 1) * pageSize)
            .Take(pageSize)
            .Select(p => new AdminFeedPostDto(
                p.Id, p.Text, p.Images, p.CreatedAt,
                new FeedAuthorDto(p.Therapist!.Id, p.Therapist.FullName, p.Therapist.Slug, p.Therapist.Title, p.Therapist.PhotoUrl, p.Therapist.Accent),
                p.Likes.Count,
                p.Comments.OrderBy(c => c.Id)
                    .Select(c => new AdminFeedCommentDto(c.Id, c.Text, c.CreatedAt, c.Therapist!.FullName)).ToList()))
            .ToListAsync(ct);

        return new PagedResult<AdminFeedPostDto>(posts, page, pageSize, total);
    }

    [HttpDelete("{id:int}")]
    public async Task<IActionResult> DeletePost(int id, CancellationToken ct) =>
        await db.FeedPosts.Where(p => p.Id == id).ExecuteDeleteAsync(ct) == 0 ? NotFound() : NoContent();

    [HttpDelete("comments/{id:int}")]
    public async Task<IActionResult> DeleteComment(int id, CancellationToken ct) =>
        await db.FeedComments.Where(c => c.Id == id).ExecuteDeleteAsync(ct) == 0 ? NotFound() : NoContent();
}
