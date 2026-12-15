namespace Continum.Api.Models;

/// <summary>A short post by a therapist in the social feed. (Long-form articles are <see cref="Post"/>.)</summary>
public class FeedPost
{
    public int Id { get; set; }

    public int TherapistId { get; set; }

    public Therapist? Therapist { get; set; }

    /// <summary>Plain text; #hashtags and links are turned into links when shown.</summary>
    public string Text { get; set; } = string.Empty;

    /// <summary>Relative URLs of images uploaded to this site.</summary>
    public List<string> Images { get; set; } = [];

    /// <summary>The hashtags in <see cref="Text"/>, without "#".</summary>
    public List<string> Tags { get; set; } = [];

    public DateTime CreatedAt { get; set; }

    public List<FeedLike> Likes { get; set; } = [];

    public List<FeedComment> Comments { get; set; } = [];
}

/// <summary>A like by one therapist or one client; exactly one of the two ids is set.</summary>
public class FeedLike
{
    public int Id { get; set; }

    public int FeedPostId { get; set; }

    public int? TherapistId { get; set; }

    public int? ClientId { get; set; }

    public DateTime CreatedAt { get; set; }
}

/// <summary>A comment. Only therapists comment, so a client's name never appears in public.</summary>
public class FeedComment
{
    public int Id { get; set; }

    public int FeedPostId { get; set; }

    public int TherapistId { get; set; }

    public Therapist? Therapist { get; set; }

    public required string Text { get; set; }

    public DateTime CreatedAt { get; set; }
}

/// <summary>
/// A therapist or client following a therapist; exactly one follower id is set.
/// Clients can't be followed, and therapists only see how many clients follow them.
/// </summary>
public class TherapistFollow
{
    public int Id { get; set; }

    /// <summary>The therapist being followed.</summary>
    public int TherapistId { get; set; }

    public Therapist? Therapist { get; set; }

    public int? FollowerTherapistId { get; set; }

    public Therapist? FollowerTherapist { get; set; }

    public int? FollowerClientId { get; set; }

    public DateTime CreatedAt { get; set; }
}
