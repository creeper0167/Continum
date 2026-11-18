namespace Continum.Api.Models;

/// <summary>A private journal entry. Only the client who wrote it can read it.</summary>
public class JournalEntry
{
    public int Id { get; set; }

    public int ClientId { get; set; }

    public Client? Client { get; set; }

    public string? Title { get; set; }

    public required string Content { get; set; }

    /// <summary>Optional mood from 1 (very low) to 5 (very good).</summary>
    public int? Mood { get; set; }

    public DateTime CreatedAt { get; set; }

    public DateTime UpdatedAt { get; set; }
}
