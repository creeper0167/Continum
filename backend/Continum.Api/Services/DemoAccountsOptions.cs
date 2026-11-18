namespace Continum.Api.Services;

/// <summary>
/// Development-only demo logins (set in appsettings.Development.json). When configured, the seeder gives the
/// first therapist a panel login and creates a sample client with a few sessions and journal entries.
/// </summary>
public class DemoAccountsOptions
{
    public const string SectionName = "DemoAccounts";

    public string Password { get; set; } = string.Empty;

    public string TherapistPhone { get; set; } = string.Empty;

    public string ClientPhone { get; set; } = string.Empty;

    public string ClientName { get; set; } = "مراجع نمونه";
}
