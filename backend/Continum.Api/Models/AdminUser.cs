namespace Continum.Api.Models;

public class AdminUser
{
    public int Id { get; set; }

    public required string Username { get; set; }

    public string DisplayName { get; set; } = string.Empty;

    public string PasswordHash { get; set; } = string.Empty;

    public DateTime CreatedAt { get; set; }
}
