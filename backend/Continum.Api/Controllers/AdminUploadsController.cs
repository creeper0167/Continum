using Continum.Api.Contracts;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace Continum.Api.Controllers;

[ApiController]
[Route("api/admin/uploads")]
[Authorize(Roles = "Admin")]
public class AdminUploadsController(IWebHostEnvironment env, TimeProvider clock) : ControllerBase
{
    private const long MaxFileSize = 5 * 1024 * 1024;

    private static readonly Dictionary<string, string> AllowedTypes = new(StringComparer.OrdinalIgnoreCase)
    {
        ["image/jpeg"] = ".jpg",
        ["image/png"] = ".png",
        ["image/webp"] = ".webp",
        ["image/gif"] = ".gif",
    };

    [HttpPost]
    [RequestSizeLimit(MaxFileSize + 64 * 1024)]
    public async Task<ActionResult<UploadResponse>> Upload(IFormFile file, CancellationToken ct)
    {
        if (file.Length is 0 or > MaxFileSize)
        {
            return Problem(statusCode: StatusCodes.Status400BadRequest, title: "حجم تصویر باید کمتر از ۵ مگابایت باشد.");
        }

        if (!AllowedTypes.TryGetValue(file.ContentType, out var extension) || !await HasImageSignatureAsync(file, ct))
        {
            return Problem(statusCode: StatusCodes.Status400BadRequest, title: "فقط تصاویر JPG، PNG، WebP و GIF مجاز هستند.");
        }

        var now = clock.GetUtcNow();
        var relativeFolder = Path.Combine("uploads", now.ToString("yyyy"), now.ToString("MM"));
        var webRoot = env.WebRootPath ?? Path.Combine(env.ContentRootPath, "wwwroot");
        var folder = Path.Combine(webRoot, relativeFolder);
        Directory.CreateDirectory(folder);

        var fileName = $"{Guid.NewGuid():N}{extension}";
        await using (var stream = System.IO.File.Create(Path.Combine(folder, fileName)))
        {
            await file.CopyToAsync(stream, ct);
        }

        var url = "/" + Path.Combine(relativeFolder, fileName).Replace('\\', '/');
        return new UploadResponse(url);
    }

    /// <summary>Checks the file's magic bytes so a renamed non-image is rejected.</summary>
    private static async Task<bool> HasImageSignatureAsync(IFormFile file, CancellationToken ct)
    {
        var header = new byte[12];
        await using var stream = file.OpenReadStream();
        var read = await stream.ReadAtLeastAsync(header, header.Length, throwOnEndOfStream: false, ct);
        if (read < 4)
        {
            return false;
        }

        return header switch
        {
            [0xFF, 0xD8, 0xFF, ..] => true,                                   // JPEG
            [0x89, 0x50, 0x4E, 0x47, ..] => true,                             // PNG
            [0x47, 0x49, 0x46, 0x38, ..] => true,                             // GIF
            [0x52, 0x49, 0x46, 0x46, _, _, _, _, 0x57, 0x45, 0x42, 0x50] => true, // WEBP
            _ => false,
        };
    }
}
