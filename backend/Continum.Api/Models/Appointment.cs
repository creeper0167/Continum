namespace Continum.Api.Models;

public enum AppointmentStatus
{
    Pending = 0,
    Confirmed = 1,
    Cancelled = 2,
}

public enum SessionType
{
    Online = 0,
    InPerson = 1,
}

public class Appointment
{
    public int Id { get; set; }

    public int TherapistId { get; set; }

    public Therapist? Therapist { get; set; }

    /// <summary>The signed-in client who booked. Null for bookings made before accounts existed.</summary>
    public int? ClientId { get; set; }

    public Client? Client { get; set; }

    /// <summary>Start time in the clinic's local time zone (Booking:TimeZone).</summary>
    public DateTime StartsAt { get; set; }

    public int DurationMinutes { get; set; }

    public SessionType SessionType { get; set; }

    /// <summary>Client's name at booking time.</summary>
    public required string ClientName { get; set; }

    /// <summary>Iranian mobile number, normalized to 09xxxxxxxxx.</summary>
    public required string ClientPhone { get; set; }

    public string? Note { get; set; }

    public AppointmentStatus Status { get; set; } = AppointmentStatus.Pending;

    public DateTime CreatedAt { get; set; }

    public DateTime UpdatedAt { get; set; }
}
