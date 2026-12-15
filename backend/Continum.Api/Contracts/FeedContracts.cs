using System.ComponentModel.DataAnnotations;
using Continum.Api.Models;

namespace Continum.Api.Contracts;

/// <summary>The public identity shown next to posts, comments and suggestions.</summary>
public record FeedAuthorDto(int Id, string FullName, string Slug, string Title, string? PhotoUrl, string Accent);

public record FeedPostDto(
    int Id,
    string Text,
    IReadOnlyList<string> Images,
    IReadOnlyList<string> Tags,
    DateTime CreatedAt,
    FeedAuthorDto Author,
    int LikeCount,
    int CommentCount,
    bool Liked,
    bool FollowingAuthor,
    bool Mine);

/// <summary>Newest first; pass <paramref name="NextBefore"/> as "before" to get the next page.</summary>
public record FeedPageDto(IReadOnlyList<FeedPostDto> Items, int? NextBefore);

public record FeedCommentDto(int Id, string Text, DateTime CreatedAt, FeedAuthorDto Author, bool CanDelete);

public record FeedPostDetailDto(FeedPostDto Post, IReadOnlyList<FeedCommentDto> Comments, bool CanComment);

/// <summary>
/// The viewer's own card. Therapist, approval, follower and post counts are null for clients.
/// <paramref name="CanPost"/> is true only for therapists who are public.
/// </summary>
public record FeedMeDto(
    string Name, FeedAuthorDto? Therapist, int FollowingCount, int? FollowerCount, int? PostCount,
    bool CanPost, TherapistApproval? Approval);

public record FeedSuggestionDto(FeedAuthorDto Therapist, IReadOnlyList<string> Specialties, int FollowerCount);

public record FeedSidebarDto(FeedMeDto Me, IReadOnlyList<FeedSuggestionDto> Suggestions, IReadOnlyList<TagCountDto> Topics);

public record TherapistSocialDto(int FollowerCount, int FollowingCount, int PostCount, bool IsFollowing, bool IsMe);

public record ConnectionDto(FeedAuthorDto Therapist, bool IsFollowing);

/// <summary>Therapist followers are listed by name; client followers are only counted.</summary>
public record ConnectionsDto(
    IReadOnlyList<ConnectionDto> Following, IReadOnlyList<ConnectionDto> Followers, int ClientFollowerCount);

public class CreateFeedPostRequest
{
    [StringLength(3000, ErrorMessage = "متن پست حداکثر ۳۰۰۰ کاراکتر است.")]
    public string? Text { get; set; }

    public List<string>? Images { get; set; }
}

public class CreateFeedCommentRequest
{
    [Required(ErrorMessage = "متن دیدگاه را بنویسید.")]
    [StringLength(1000, ErrorMessage = "دیدگاه حداکثر ۱۰۰۰ کاراکتر است.")]
    public string Text { get; set; } = string.Empty;
}

public record AdminFeedCommentDto(int Id, string Text, DateTime CreatedAt, string AuthorName);

public record AdminFeedPostDto(
    int Id, string Text, IReadOnlyList<string> Images, DateTime CreatedAt, FeedAuthorDto Author, int LikeCount,
    IReadOnlyList<AdminFeedCommentDto> Comments);
