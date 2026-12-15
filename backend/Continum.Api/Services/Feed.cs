using System.Linq.Expressions;
using System.Security.Claims;
using System.Text.RegularExpressions;
using Continum.Api.Contracts;
using Continum.Api.Data;
using Continum.Api.Models;

namespace Continum.Api.Services;

/// <summary>The signed-in person using the feed: exactly one of the two is set.</summary>
public record Viewer(Therapist? Therapist, Client? Client)
{
    public int? TherapistId => Therapist?.Id;

    public int? ClientId => Client?.Id;
}

/// <summary>Queries and parsing shared by the feed endpoints.</summary>
public static partial class Feed
{
    public const int MaxImages = 4;

    /// <summary>Returns null when the token no longer matches an account.</summary>
    public static async Task<Viewer?> FindViewerAsync(this AppDbContext db, ClaimsPrincipal user, CancellationToken ct)
    {
        if (user.IsInRole(Roles.Therapist))
            return await db.FindCurrentTherapistAsync(user, ct) is { } therapist ? new Viewer(therapist, null) : null;
        if (user.IsInRole(Roles.Client))
            return await db.FindCurrentClientAsync(user, ct) is { } client ? new Viewer(null, client) : null;
        return null;
    }

    public static FeedAuthorDto AuthorOf(Therapist t) => new(t.Id, t.FullName, t.Slug, t.Title, t.PhotoUrl, t.Accent);

    /// <summary>Maps posts in SQL, with counts and the viewer's own like and follow.</summary>
    public static Expression<Func<FeedPost, FeedPostDto>> ToDto(AppDbContext db, Viewer viewer)
    {
        var therapistId = viewer.TherapistId;
        var clientId = viewer.ClientId;
        return p => new FeedPostDto(
            p.Id, p.Text, p.Images, p.Tags, p.CreatedAt,
            new FeedAuthorDto(p.Therapist!.Id, p.Therapist.FullName, p.Therapist.Slug, p.Therapist.Title, p.Therapist.PhotoUrl, p.Therapist.Accent),
            p.Likes.Count,
            p.Comments.Count(c => c.Therapist!.IsActive),
            p.Likes.Any(l => l.TherapistId == therapistId && l.ClientId == clientId),
            db.TherapistFollows.Any(f =>
                f.TherapistId == p.TherapistId && f.FollowerTherapistId == therapistId && f.FollowerClientId == clientId),
            p.TherapistId == therapistId);
    }

    public static IQueryable<TherapistFollow> By(this IQueryable<TherapistFollow> follows, Viewer viewer)
    {
        var therapistId = viewer.TherapistId;
        var clientId = viewer.ClientId;
        return follows.Where(f => f.FollowerTherapistId == therapistId && f.FollowerClientId == clientId);
    }

    /// <summary>Hashtags written in the text, e.g. «#اضطراب» or «#زوج‌درمانی».</summary>
    public static List<string> ParseTags(string text) =>
        TextHelpers.NormalizeTags(Hashtag().Matches(text).Select(m => m.Groups[1].Value));

    /// <summary>Only images uploaded to this site, so a post can't make readers load a third-party URL.</summary>
    public static bool IsUploadedImage(string url) => UploadedImage().IsMatch(url);

    [GeneratedRegex(@"(?<![\p{L}\p{N}_/#])#([\p{L}\p{M}\p{N}_‌]+)")]
    private static partial Regex Hashtag();

    [GeneratedRegex(@"\A/uploads/\d{4}/\d{2}/[0-9a-f]{32}\.(jpg|png|webp|gif)\z")]
    private static partial Regex UploadedImage();
}
