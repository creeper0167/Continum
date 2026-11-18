using System.Security.Claims;
using Continum.Api.Data;
using Continum.Api.Models;
using Microsoft.EntityFrameworkCore;

namespace Continum.Api.Services;

/// <summary>
/// Loads the signed-in client or therapist. The token's login phone must still match the account,
/// so removing or changing a therapist's login phone in the admin panel ends their sessions.
/// </summary>
public static class CurrentAccount
{
    public static Task<Client?> FindCurrentClientAsync(this AppDbContext db, ClaimsPrincipal user, CancellationToken ct)
    {
        var id = user.GetUserId();
        var login = user.GetLogin();
        return db.Clients.SingleOrDefaultAsync(c => c.Id == id && c.Phone == login, ct);
    }

    public static Task<Therapist?> FindCurrentTherapistAsync(this AppDbContext db, ClaimsPrincipal user, CancellationToken ct)
    {
        var id = user.GetUserId();
        var login = user.GetLogin();
        return db.Therapists.SingleOrDefaultAsync(t => t.Id == id && t.LoginPhone == login, ct);
    }
}
