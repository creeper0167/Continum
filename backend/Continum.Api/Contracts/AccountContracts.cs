using System.ComponentModel.DataAnnotations;

namespace Continum.Api.Contracts;

public enum AccountRole
{
    Client,
    Therapist,
}

public class AccountLoginRequest
{
    public AccountRole Role { get; set; }

    [Required(ErrorMessage = "شماره موبایل را وارد کنید.")]
    public string Phone { get; set; } = string.Empty;

    [Required(ErrorMessage = "رمز عبور را وارد کنید.")]
    public string Password { get; set; } = string.Empty;
}

public class RegisterRequest
{
    [Required(ErrorMessage = "نام خود را وارد کنید.")]
    [StringLength(100, MinimumLength = 2, ErrorMessage = "نام باید بین ۲ تا ۱۰۰ کاراکتر باشد.")]
    public string FullName { get; set; } = string.Empty;

    [Required(ErrorMessage = "شماره موبایل را وارد کنید.")]
    public string Phone { get; set; } = string.Empty;

    [Required(ErrorMessage = "رمز عبور را وارد کنید.")]
    [StringLength(100, MinimumLength = 8, ErrorMessage = "رمز عبور باید حداقل ۸ کاراکتر باشد.")]
    public string Password { get; set; } = string.Empty;

    /// <summary>Agreement to record and transcribe video sessions for the therapist.</summary>
    public bool TranscriptionConsent { get; set; }
}

public class ConsentRequest
{
    public bool TranscriptionConsent { get; set; }
}

public record AccountSessionDto(string Token, DateTime ExpiresAt, AccountRole Role, string DisplayName);

public record AccountProfileDto(AccountRole Role, int Id, string FullName, string Phone, DateTime MemberSince, bool? TranscriptionConsent);

public class UpdateProfileRequest
{
    [Required(ErrorMessage = "نام خود را وارد کنید.")]
    [StringLength(100, MinimumLength = 2, ErrorMessage = "نام باید بین ۲ تا ۱۰۰ کاراکتر باشد.")]
    public string FullName { get; set; } = string.Empty;
}

public class ChangePasswordRequest
{
    [Required(ErrorMessage = "رمز عبور فعلی را وارد کنید.")]
    public string CurrentPassword { get; set; } = string.Empty;

    [Required(ErrorMessage = "رمز عبور جدید را وارد کنید.")]
    [StringLength(100, MinimumLength = 8, ErrorMessage = "رمز عبور جدید باید حداقل ۸ کاراکتر باشد.")]
    public string NewPassword { get; set; } = string.Empty;
}
