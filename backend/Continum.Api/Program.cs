using System.Text;
using System.Text.Json;
using System.Text.Json.Serialization;
using System.Threading.RateLimiting;
using Continum.Api.Data;
using Continum.Api.Models;
using Continum.Api.Services;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.AspNetCore.HttpOverrides;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.Tokens;

var builder = WebApplication.CreateBuilder(args);

// ---- Configuration ----
builder.Services.Configure<JwtOptions>(builder.Configuration.GetSection(JwtOptions.SectionName));
builder.Services.Configure<AdminSeedOptions>(builder.Configuration.GetSection(AdminSeedOptions.SectionName));
builder.Services.Configure<BookingOptions>(builder.Configuration.GetSection(BookingOptions.SectionName));
builder.Services.Configure<DemoAccountsOptions>(builder.Configuration.GetSection(DemoAccountsOptions.SectionName));
builder.Services.Configure<VideoOptions>(builder.Configuration.GetSection(VideoOptions.SectionName));
builder.Services.Configure<TranscriptionOptions>(builder.Configuration.GetSection(TranscriptionOptions.SectionName));

var jwt = builder.Configuration.GetSection(JwtOptions.SectionName).Get<JwtOptions>() ?? new JwtOptions();
if (Encoding.UTF8.GetByteCount(jwt.Key) < 32)
{
    throw new InvalidOperationException(
        "Jwt:Key must be configured with at least 32 characters (use user-secrets or an environment variable).");
}

// ---- Services ----
builder.Services.AddDbContext<AppDbContext>(options =>
    options.UseSqlite(builder.Configuration.GetConnectionString("Default") ?? "Data Source=continum.db"));

builder.Services.AddSingleton(TimeProvider.System);
builder.Services.AddSingleton<TokenService>();
builder.Services.AddSingleton<IPasswordHasher<AdminUser>, PasswordHasher<AdminUser>>();
builder.Services.AddSingleton<IPasswordHasher<Therapist>, PasswordHasher<Therapist>>();
builder.Services.AddSingleton<IPasswordHasher<Client>, PasswordHasher<Client>>();
builder.Services.AddScoped<BookingService>();
builder.Services.AddSingleton<ImageUploads>();
builder.Services.AddSingleton<LiveKitTokens>();
// Session transcripts: recorder service -> audio chunks -> self-hosted Whisper -> timed dialogue.
builder.Services.AddHttpClient<WhisperClient>(c => c.Timeout = TimeSpan.FromMinutes(30));
builder.Services.AddHttpClient<RecorderClient>(c => c.Timeout = TimeSpan.FromSeconds(10));
builder.Services.AddScoped<SessionRecordingTrigger>();
builder.Services.AddHostedService<TranscriptionWorker>();

builder.Services
    .AddAuthentication(JwtBearerDefaults.AuthenticationScheme)
    .AddJwtBearer(options =>
    {
        options.MapInboundClaims = false;
        options.TokenValidationParameters = new TokenValidationParameters
        {
            ValidateIssuer = true,
            ValidIssuer = jwt.Issuer,
            ValidateAudience = true,
            ValidAudience = jwt.Audience,
            ValidateIssuerSigningKey = true,
            IssuerSigningKey = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(jwt.Key)),
            ValidateLifetime = true,
            ClockSkew = TimeSpan.FromMinutes(1),
            NameClaimType = "unique_name",
            RoleClaimType = "role",
        };
    });
builder.Services.AddAuthorization();

builder.Services.AddRateLimiter(options =>
{
    options.RejectionStatusCode = StatusCodes.Status429TooManyRequests;
    options.AddPolicy("login", context => RateLimitPartition.GetFixedWindowLimiter(
        context.Connection.RemoteIpAddress?.ToString() ?? "unknown",
        _ => new FixedWindowRateLimiterOptions { PermitLimit = 10, Window = TimeSpan.FromMinutes(1) }));
    options.AddPolicy("booking", context => RateLimitPartition.GetFixedWindowLimiter(
        context.Connection.RemoteIpAddress?.ToString() ?? "unknown",
        _ => new FixedWindowRateLimiterOptions { PermitLimit = 10, Window = TimeSpan.FromMinutes(10) }));
});

builder.Services.AddProblemDetails();
builder.Services.AddControllers().AddJsonOptions(options =>
    options.JsonSerializerOptions.Converters.Add(new JsonStringEnumConverter(JsonNamingPolicy.CamelCase)));
builder.Services.AddOpenApi();

var app = builder.Build();

// ---- Pipeline ----
if (app.Environment.IsDevelopment())
{
    app.MapOpenApi();
}
else
{
    app.UseExceptionHandler();
    app.UseHttpsRedirection();
}

// The Next.js server calls this API on behalf of visitors and sends their IP in X-Forwarded-For.
// Only loopback is trusted by default; when the frontend runs elsewhere (e.g. another container),
// list its network in ForwardedHeaders:KnownNetworks (CIDR, e.g. "172.28.0.0/16").
var forwarded = new ForwardedHeadersOptions { ForwardedHeaders = ForwardedHeaders.XForwardedFor };
foreach (var cidr in app.Configuration.GetSection("ForwardedHeaders:KnownNetworks").Get<string[]>() ?? [])
{
    forwarded.KnownIPNetworks.Add(System.Net.IPNetwork.Parse(cidr));
}
app.UseForwardedHeaders(forwarded);
app.UseStaticFiles(); // serves wwwroot/uploads
app.UseRateLimiter();
app.UseAuthentication();
app.UseAuthorization();

app.MapControllers();
app.MapGet("/health", () => Results.Ok(new { status = "ok" }));

// Sample posts, therapists and demo accounts: on in Development, opt-in elsewhere with Seed:SampleData=true.
await DbSeeder.SeedAsync(app.Services,
    seedSamplePosts: app.Configuration.GetValue("Seed:SampleData", app.Environment.IsDevelopment()));

app.Run();
