using System.Security.Cryptography;
using System.Text;
using System.Text.Json;
using Continum.Api.Models;
using Microsoft.Extensions.Options;

namespace Continum.Api.Services;

public class VideoOptions
{
    public const string SectionName = "Video";

    /// <summary>LiveKit URL the browser connects to, e.g. wss://video.example.com (ws://localhost:7880 in development).</summary>
    public string ServerUrl { get; set; } = "ws://localhost:7880";

    public string ApiKey { get; set; } = string.Empty;

    /// <summary>LiveKit API secret; signs room tokens and verifies webhooks.</summary>
    public string ApiSecret { get; set; } = string.Empty;

    /// <summary>The room opens this many minutes before the session starts.</summary>
    public int JoinEarlyMinutes { get; set; } = 10;

    /// <summary>The room stays joinable this many minutes after the session's scheduled end.</summary>
    public int LateGraceMinutes { get; set; } = 30;

    /// <summary>Panels show the join button from this many minutes before the start.</summary>
    public int ShowButtonMinutes { get; set; } = 60;

    public bool IsConfigured => !string.IsNullOrWhiteSpace(ApiKey) && !string.IsNullOrWhiteSpace(ApiSecret);
}

/// <summary>When a video session can be joined. All times are clinic-local.</summary>
public static class VideoRules
{
    public static string RoomName(int appointmentId) => $"appointment-{appointmentId}";

    public static (DateTime Opens, DateTime Closes) Window(Appointment a, VideoOptions o) =>
        (a.StartsAt.AddMinutes(-o.JoinEarlyMinutes), a.StartsAt.AddMinutes(a.DurationMinutes + o.LateGraceMinutes));

    /// <summary>Why the session can never be joined, or null when it can be (now or later).</summary>
    public static string? Blocker(Appointment a, DateTime now, VideoOptions o)
    {
        if (a.SessionType != SessionType.Online) return "این جلسه حضوری است و تماس تصویری ندارد.";
        if (a.Status == AppointmentStatus.Cancelled) return "این نوبت لغو شده است.";
        if (a.Status == AppointmentStatus.Pending) return "این نوبت هنوز توسط درمانگر تأیید نشده است.";
        return now > Window(a, o).Closes ? "زمان این جلسه به پایان رسیده است." : null;
    }

    /// <summary>Whether panels should offer a «join» button right now.</summary>
    public static bool ShowJoinButton(Appointment a, DateTime now, VideoOptions o) =>
        Blocker(a, now, o) is null && now >= a.StartsAt.AddMinutes(-o.ShowButtonMinutes);
}

/// <summary>
/// LiveKit access tokens and webhook verification. Both are HS256 JWTs signed with the API secret; they are built
/// by hand because LiveKit's development secret is shorter than the 256-bit minimum the .NET JWT library enforces.
/// </summary>
public class LiveKitTokens(IOptions<VideoOptions> options)
{
    private readonly VideoOptions _options = options.Value;

    public string CreateJoinToken(string identity, string displayName, string room, object metadata, DateTime expiresUtc)
    {
        var now = DateTimeOffset.UtcNow.ToUnixTimeSeconds();
        var payload = new Dictionary<string, object>
        {
            ["iss"] = _options.ApiKey,
            ["sub"] = identity,
            ["name"] = displayName,
            ["nbf"] = now - 10,
            ["exp"] = new DateTimeOffset(expiresUtc, TimeSpan.Zero).ToUnixTimeSeconds(),
            ["metadata"] = JsonSerializer.Serialize(metadata),
            ["video"] = new Dictionary<string, object>
            {
                ["room"] = room,
                ["roomJoin"] = true,
                ["canPublish"] = true,
                ["canSubscribe"] = true,
                ["canPublishData"] = true,
            },
        };
        return Sign(payload);
    }

    /// <summary>
    /// Token for the recorder service: a hidden participant that only subscribes, so the people in the call
    /// never see it as a participant (the call screen shows a «transcribing» notice instead).
    /// </summary>
    public string CreateRecorderToken(string room, DateTime expiresUtc)
    {
        var payload = new Dictionary<string, object>
        {
            ["iss"] = _options.ApiKey,
            ["sub"] = "recorder",
            ["name"] = "recorder",
            ["nbf"] = DateTimeOffset.UtcNow.ToUnixTimeSeconds() - 10,
            ["exp"] = new DateTimeOffset(expiresUtc, TimeSpan.Zero).ToUnixTimeSeconds(),
            ["video"] = new Dictionary<string, object>
            {
                ["room"] = room,
                ["roomJoin"] = true,
                ["canPublish"] = false,
                ["canPublishData"] = false,
                ["canSubscribe"] = true,
                ["hidden"] = true,
                ["recorder"] = true,
            },
        };
        return Sign(payload);
    }

    /// <summary>
    /// Checks a webhook's Authorization header: a JWT from our API key, signed with our secret, whose
    /// "sha256" claim matches the request body.
    /// </summary>
    public bool VerifyWebhook(string? authorization, byte[] body)
    {
        if (string.IsNullOrWhiteSpace(authorization) || !_options.IsConfigured) return false;
        var token = authorization.StartsWith("Bearer ", StringComparison.OrdinalIgnoreCase) ? authorization[7..] : authorization;
        var parts = token.Split('.');
        if (parts.Length != 3) return false;

        var expected = Hmac($"{parts[0]}.{parts[1]}");
        byte[] actual;
        try
        {
            actual = Base64UrlDecode(parts[2]);
        }
        catch (FormatException)
        {
            return false;
        }
        if (!CryptographicOperations.FixedTimeEquals(expected, actual)) return false;

        try
        {
            using var doc = JsonDocument.Parse(Base64UrlDecode(parts[1]));
            var root = doc.RootElement;
            if (root.TryGetProperty("iss", out var iss) && iss.GetString() != _options.ApiKey) return false;
            if (root.TryGetProperty("exp", out var exp) && exp.GetInt64() < DateTimeOffset.UtcNow.ToUnixTimeSeconds() - 60) return false;
            if (!root.TryGetProperty("sha256", out var sha)) return false;
            return sha.GetString() == Convert.ToBase64String(SHA256.HashData(body));
        }
        catch (Exception e) when (e is JsonException or FormatException or InvalidOperationException)
        {
            return false;
        }
    }

    private string Sign(object payload)
    {
        var header = Base64UrlEncode(Encoding.UTF8.GetBytes("""{"alg":"HS256","typ":"JWT"}"""));
        var body = Base64UrlEncode(JsonSerializer.SerializeToUtf8Bytes(payload));
        return $"{header}.{body}.{Base64UrlEncode(Hmac($"{header}.{body}"))}";
    }

    private byte[] Hmac(string data) =>
        HMACSHA256.HashData(Encoding.UTF8.GetBytes(_options.ApiSecret), Encoding.UTF8.GetBytes(data));

    private static string Base64UrlEncode(byte[] bytes) =>
        Convert.ToBase64String(bytes).TrimEnd('=').Replace('+', '-').Replace('/', '_');

    private static byte[] Base64UrlDecode(string value)
    {
        var s = value.Replace('-', '+').Replace('_', '/');
        return Convert.FromBase64String(s.PadRight(s.Length + (4 - s.Length % 4) % 4, '='));
    }
}
