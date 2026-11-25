namespace Continum.Api.Models;

/// <summary>A client (مراجع) who signs up on the site to book sessions and keep a journal.</summary>
public class Client
{
    public int Id { get; set; }

    public required string FullName { get; set; }

    /// <summary>Iranian mobile number, normalized to 09xxxxxxxxx. Used to sign in.</summary>
    public required string Phone { get; set; }

    public string PasswordHash { get; set; } = string.Empty;

    public DateTime CreatedAt { get; set; }

    public DateTime? LastLoginAt { get; set; }

    /// <summary>The client agreed that their video sessions may be recorded and transcribed for their therapist.</summary>
    public bool TranscriptionConsent { get; set; }

    public DateTime? TranscriptionConsentAt { get; set; }
}
