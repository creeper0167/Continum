using System.ComponentModel.DataAnnotations;
using Continum.Api.Models;

namespace Continum.Api.Contracts;

public record PagedResult<T>(IReadOnlyList<T> Items, int Page, int PageSize, int TotalCount)
{
    public int TotalPages => PageSize == 0 ? 0 : (int)Math.Ceiling(TotalCount / (double)PageSize);
}

public record PostSummaryDto(
    int Id,
    string Title,
    string Slug,
    string Excerpt,
    string? CoverImageUrl,
    IReadOnlyList<string> Tags,
    string AuthorName,
    int ReadingTimeMinutes,
    DateTime? PublishedAt)
{
    public static PostSummaryDto From(Post p) => new(
        p.Id, p.Title, p.Slug, p.Excerpt, p.CoverImageUrl, p.Tags, p.AuthorName, p.ReadingTimeMinutes, p.PublishedAt);
}

public record PostDetailDto(
    int Id,
    string Title,
    string Slug,
    string Excerpt,
    string Content,
    string? CoverImageUrl,
    IReadOnlyList<string> Tags,
    string AuthorName,
    int ReadingTimeMinutes,
    DateTime? PublishedAt,
    DateTime UpdatedAt)
{
    public static PostDetailDto From(Post p) => new(
        p.Id, p.Title, p.Slug, p.Excerpt, p.Content, p.CoverImageUrl, p.Tags, p.AuthorName,
        p.ReadingTimeMinutes, p.PublishedAt, p.UpdatedAt);
}

public record AdminPostListItemDto(
    int Id,
    string Title,
    string Slug,
    bool IsPublished,
    IReadOnlyList<string> Tags,
    DateTime CreatedAt,
    DateTime UpdatedAt,
    DateTime? PublishedAt)
{
    public static AdminPostListItemDto From(Post p) => new(
        p.Id, p.Title, p.Slug, p.IsPublished, p.Tags, p.CreatedAt, p.UpdatedAt, p.PublishedAt);
}

public record AdminPostDto(
    int Id,
    string Title,
    string Slug,
    string Excerpt,
    string Content,
    string? CoverImageUrl,
    IReadOnlyList<string> Tags,
    string AuthorName,
    bool IsPublished,
    int ReadingTimeMinutes,
    DateTime CreatedAt,
    DateTime UpdatedAt,
    DateTime? PublishedAt)
{
    public static AdminPostDto From(Post p) => new(
        p.Id, p.Title, p.Slug, p.Excerpt, p.Content, p.CoverImageUrl, p.Tags, p.AuthorName,
        p.IsPublished, p.ReadingTimeMinutes, p.CreatedAt, p.UpdatedAt, p.PublishedAt);
}

public class SavePostRequest
{
    [Required(ErrorMessage = "عنوان الزامی است.")]
    [StringLength(200, MinimumLength = 3, ErrorMessage = "عنوان باید بین ۳ تا ۲۰۰ کاراکتر باشد.")]
    public string Title { get; set; } = string.Empty;

    /// <summary>Optional. Generated from the title when empty.</summary>
    [StringLength(200, ErrorMessage = "نامک حداکثر ۲۰۰ کاراکتر است.")]
    public string? Slug { get; set; }

    /// <summary>Optional. Generated from the content when empty.</summary>
    [StringLength(500, ErrorMessage = "خلاصه حداکثر ۵۰۰ کاراکتر است.")]
    public string? Excerpt { get; set; }

    [Required(ErrorMessage = "متن نوشته الزامی است.")]
    [MinLength(10, ErrorMessage = "متن نوشته خیلی کوتاه است.")]
    public string Content { get; set; } = string.Empty;

    [StringLength(500)]
    public string? CoverImageUrl { get; set; }

    public List<string>? Tags { get; set; }

    [StringLength(100)]
    public string? AuthorName { get; set; }

    public bool IsPublished { get; set; }
}

public record TagCountDto(string Name, int Count);
