namespace Continum.Api.Models;

public class Post
{
    public int Id { get; set; }

    public required string Title { get; set; }

    /// <summary>URL-friendly identifier. Persian characters are allowed.</summary>
    public required string Slug { get; set; }

    public string Excerpt { get; set; } = string.Empty;

    /// <summary>Post body in Markdown.</summary>
    public string Content { get; set; } = string.Empty;

    public string? CoverImageUrl { get; set; }

    public List<string> Tags { get; set; } = [];

    public string AuthorName { get; set; } = string.Empty;

    public bool IsPublished { get; set; }

    public int ReadingTimeMinutes { get; set; }

    public DateTime CreatedAt { get; set; }

    public DateTime UpdatedAt { get; set; }

    public DateTime? PublishedAt { get; set; }
}
