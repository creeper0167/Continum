namespace Continum.Api.Models;

/// <summary>Where a therapist's own sign-up stands. Accounts the admin creates are approved from the start.</summary>
public enum TherapistApproval
{
    Approved,
    Pending,
    Rejected,
}

public class Therapist
{
    public int Id { get; set; }

    public required string FullName { get; set; }

    public required string Slug { get; set; }

    /// <summary>Professional title, e.g. «روان‌شناس بالینی».</summary>
    public string Title { get; set; } = string.Empty;

    /// <summary>One or two sentences shown on the card.</summary>
    public string ShortBio { get; set; } = string.Empty;

    /// <summary>Full biography in Markdown.</summary>
    public string Bio { get; set; } = string.Empty;

    public string? PhotoUrl { get; set; }

    public List<string> Specialties { get; set; } = [];

    /// <summary>Therapy methods, e.g. «CBT» or «EMDR».</summary>
    public List<string> Approaches { get; set; } = [];

    /// <summary>Languages the therapist holds sessions in.</summary>
    public List<string> Languages { get; set; } = [];

    /// <summary>Degrees and training, one entry each.</summary>
    public List<string> Education { get; set; } = [];

    /// <summary>Professional licence or membership. Public, so only the admin sets it.</summary>
    public string License { get; set; } = string.Empty;

    public int YearsOfExperience { get; set; }

    /// <summary>Length of one bookable slot, including any break.</summary>
    public int SessionMinutes { get; set; } = 60;

    /// <summary>Session fee in Toman; null hides the price.</summary>
    public int? SessionFee { get; set; }

    public bool OffersOnline { get; set; } = true;

    public bool OffersInPerson { get; set; }

    /// <summary>Card color key (teal, sky, violet, rose, amber, lime).</summary>
    public string Accent { get; set; } = "teal";

    /// <summary>Public: listed, bookable and allowed to post. Only ever true for approved therapists.</summary>
    public bool IsActive { get; set; } = true;

    public TherapistApproval Approval { get; set; }

    /// <summary>The admin's reason for a rejection, shown to the applicant.</summary>
    public string? RejectionReason { get; set; }

    public int DisplayOrder { get; set; }

    /// <summary>Weekly working hours in the clinic's local time.</summary>
    public List<WorkingHours> Schedule { get; set; } = [];

    /// <summary>Mobile number the therapist signs in with; null means no panel access.</summary>
    public string? LoginPhone { get; set; }

    public string? PasswordHash { get; set; }

    public DateTime CreatedAt { get; set; }

    public DateTime UpdatedAt { get; set; }
}

public class WorkingHours
{
    public DayOfWeek Day { get; set; }

    public TimeOnly Start { get; set; }

    public TimeOnly End { get; set; }
}
