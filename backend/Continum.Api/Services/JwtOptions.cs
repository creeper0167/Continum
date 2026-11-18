namespace Continum.Api.Services;

public class JwtOptions
{
    public const string SectionName = "Jwt";

    public string Issuer { get; set; } = "Continum";

    public string Audience { get; set; } = "Continum.Admin";

    /// <summary>HMAC signing key. Must be at least 32 characters.</summary>
    public string Key { get; set; } = string.Empty;

    public int ExpiryHours { get; set; } = 8;
}

public class AdminSeedOptions
{
    public const string SectionName = "Admin";

    public string Username { get; set; } = "admin";

    public string DisplayName { get; set; } = "مدیر سایت";

    /// <summary>Used only to create the first admin account when none exists.</summary>
    public string Password { get; set; } = string.Empty;
}
