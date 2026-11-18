namespace Continum.Api.Models;

/// <summary>One stay of a participant in a session's video room, reported by LiveKit webhooks (UTC).</summary>
public class SessionAttendance
{
    public int Id { get; set; }

    public int AppointmentId { get; set; }

    /// <summary>"client" or "therapist".</summary>
    public required string Role { get; set; }

    public DateTime JoinedAt { get; set; }

    public DateTime? LeftAt { get; set; }
}
