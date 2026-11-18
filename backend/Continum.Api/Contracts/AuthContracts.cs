using System.ComponentModel.DataAnnotations;

namespace Continum.Api.Contracts;

public class LoginRequest
{
    [Required(ErrorMessage = "نام کاربری الزامی است.")]
    public string Username { get; set; } = string.Empty;

    [Required(ErrorMessage = "رمز عبور الزامی است.")]
    public string Password { get; set; } = string.Empty;
}

public record LoginResponse(string Token, DateTime ExpiresAt, string Username, string DisplayName);

public record CurrentUserDto(string Username, string DisplayName);

public record UploadResponse(string Url);
