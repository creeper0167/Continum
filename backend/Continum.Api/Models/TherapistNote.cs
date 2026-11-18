namespace Continum.Api.Models;

/// <summary>A therapist's private note about one of their clients. Clients never see these.</summary>
public class TherapistNote
{
    public int Id { get; set; }

    public int TherapistId { get; set; }

    public int ClientId { get; set; }

    public Client? Client { get; set; }

    public required string Content { get; set; }

    public DateTime CreatedAt { get; set; }
}
