namespace Continum.Api.Services;

/// <summary>Saves uploaded images under wwwroot/uploads after checking their size and contents.</summary>
public class ImageUploads(IWebHostEnvironment env, TimeProvider clock)
{
    public const long MaxFileSize = 5 * 1024 * 1024;

    private static readonly Dictionary<string, string> AllowedTypes = new(StringComparer.OrdinalIgnoreCase)
    {
        ["image/jpeg"] = ".jpg",
        ["image/png"] = ".png",
        ["image/webp"] = ".webp",
        ["image/gif"] = ".gif",
    };

    /// <summary>Returns the image's relative URL, or an error message.</summary>
    public async Task<(string? Url, string? Error)> SaveAsync(IFormFile file, CancellationToken ct)
    {
        if (file.Length is 0 or > MaxFileSize)
            return (null, "حجم تصویر باید کمتر از ۵ مگابایت باشد.");

        if (!AllowedTypes.TryGetValue(file.ContentType, out var extension) || !await HasImageSignatureAsync(file, ct))
            return (null, "فقط تصاویر JPG، PNG، WebP و GIF مجاز هستند.");

        var now = clock.GetUtcNow();
        var relativeFolder = Path.Combine("uploads", now.ToString("yyyy"), now.ToString("MM"));
        var webRoot = env.WebRootPath ?? Path.Combine(env.ContentRootPath, "wwwroot");
        var folder = Path.Combine(webRoot, relativeFolder);
        Directory.CreateDirectory(folder);

        var fileName = $"{Guid.NewGuid():N}{extension}";
        await using (var stream = File.Create(Path.Combine(folder, fileName)))
        {
            await file.CopyToAsync(stream, ct);
        }

        return ("/" + Path.Combine(relativeFolder, fileName).Replace('\\', '/'), null);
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
