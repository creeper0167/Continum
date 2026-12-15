using Continum.Api.Contracts;
using Continum.Api.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace Continum.Api.Controllers;

[ApiController]
[Route("api/admin/uploads")]
[Authorize(Roles = "Admin")]
public class AdminUploadsController(ImageUploads uploads) : ControllerBase
{
    [HttpPost]
    [RequestSizeLimit(ImageUploads.MaxFileSize + 64 * 1024)]
    public async Task<ActionResult<UploadResponse>> Upload(IFormFile file, CancellationToken ct)
    {
        var (url, error) = await uploads.SaveAsync(file, ct);
        return url is null
            ? Problem(statusCode: StatusCodes.Status400BadRequest, title: error)
            : new UploadResponse(url);
    }
}
