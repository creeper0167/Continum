using System.Security.Claims;
using System.Text;
using Continum.Api.Models;
using Microsoft.Extensions.Options;
using Microsoft.IdentityModel.JsonWebTokens;
using Microsoft.IdentityModel.Tokens;

namespace Continum.Api.Services;

public class TokenService(IOptions<JwtOptions> options)
{
    private readonly JwtOptions _options = options.Value;

    public (string Token, DateTime ExpiresAt) CreateToken(AdminUser user) =>
        Create(user.Id, user.Username, user.DisplayName, Roles.Admin);

    public (string Token, DateTime ExpiresAt) CreateToken(Client client) =>
        Create(client.Id, client.Phone, client.FullName, Roles.Client);

    /// <summary>The token carries the login phone, so changing or removing it in the admin panel ends existing sessions.</summary>
    public (string Token, DateTime ExpiresAt) CreateToken(Therapist therapist) =>
        Create(therapist.Id, therapist.LoginPhone ?? string.Empty, therapist.FullName, Roles.Therapist);

    private (string Token, DateTime ExpiresAt) Create(int id, string login, string displayName, string role)
    {
        var expiresAt = DateTime.UtcNow.AddHours(_options.ExpiryHours);

        var descriptor = new SecurityTokenDescriptor
        {
            Issuer = _options.Issuer,
            Audience = _options.Audience,
            Expires = expiresAt,
            Subject = new ClaimsIdentity(
            [
                new Claim(JwtRegisteredClaimNames.Sub, id.ToString()),
                new Claim(JwtRegisteredClaimNames.UniqueName, login),
                new Claim("name", displayName),
                new Claim("role", role),
            ]),
            SigningCredentials = new SigningCredentials(
                new SymmetricSecurityKey(Encoding.UTF8.GetBytes(_options.Key)),
                SecurityAlgorithms.HmacSha256),
        };

        return (new JsonWebTokenHandler().CreateToken(descriptor), expiresAt);
    }
}
