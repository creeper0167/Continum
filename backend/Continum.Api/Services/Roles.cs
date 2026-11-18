using System.Security.Claims;

namespace Continum.Api.Services;

public static class Roles
{
    public const string Admin = "Admin";
    public const string Therapist = "Therapist";
    public const string Client = "Client";
}

public static class ClaimsPrincipalExtensions
{
    /// <summary>The account id from the token's "sub" claim (AdminUser, Therapist or Client id, depending on role).</summary>
    public static int GetUserId(this ClaimsPrincipal user) =>
        int.TryParse(user.FindFirst("sub")?.Value, out var id) ? id : 0;

    /// <summary>The login identifier from "unique_name": the admin username or the user's mobile number.</summary>
    public static string GetLogin(this ClaimsPrincipal user) => user.FindFirst("unique_name")?.Value ?? string.Empty;
}
