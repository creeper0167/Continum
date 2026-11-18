using System.Globalization;
using System.Text;
using System.Text.RegularExpressions;

namespace Continum.Api.Services;

public static partial class TextHelpers
{
    /// <summary>
    /// Builds a URL slug that keeps Persian letters, Latin letters and digits,
    /// and joins words with hyphens. Arabic variants of Persian letters are normalized.
    /// </summary>
    public static string Slugify(string input)
    {
        if (string.IsNullOrWhiteSpace(input))
        {
            return string.Empty;
        }

        var normalized = NormalizePersian(input).Trim().ToLowerInvariant();
        var builder = new StringBuilder(normalized.Length);

        foreach (var ch in normalized)
        {
            if (char.IsLetterOrDigit(ch))
            {
                builder.Append(ch);
            }
            else if (char.IsWhiteSpace(ch) || ch is '-' or '_' or '‌')
            {
                // Spaces, hyphens, underscores and the Persian zero-width non-joiner become separators.
                builder.Append('-');
            }
        }

        var slug = MultipleHyphens().Replace(builder.ToString(), "-").Trim('-');
        return slug.Length > 200 ? slug[..200].Trim('-') : slug;
    }

    /// <summary>Replaces Arabic Yeh/Kaf with the Persian forms and Arabic/Persian digits with ASCII.</summary>
    public static string NormalizePersian(string input)
    {
        var builder = new StringBuilder(input.Length);
        foreach (var ch in input)
        {
            builder.Append(ch switch
            {
                'ي' => 'ی',
                'ك' => 'ک',
                >= '۰' and <= '۹' => (char)('0' + (ch - '۰')),
                >= '٠' and <= '٩' => (char)('0' + (ch - '٠')),
                _ => ch,
            });
        }

        return builder.ToString();
    }

    /// <summary>Estimates reading time for Persian text (~200 words per minute).</summary>
    /// <summary>Latin digits → Persian digits, for numbers inside Persian messages.</summary>
    public static string ToPersianDigits(string input) =>
        string.Concat(input.Select(c => c is >= '0' and <= '9' ? (char)('۰' + (c - '0')) : c));

    public static int EstimateReadingMinutes(string content)
    {
        if (string.IsNullOrWhiteSpace(content))
        {
            return 1;
        }

        var words = content.Split((char[]?)null, StringSplitOptions.RemoveEmptyEntries).Length;
        return Math.Max(1, (int)Math.Ceiling(words / 200.0));
    }

    /// <summary>Strips the most common Markdown syntax to build a plain-text excerpt.</summary>
    public static string BuildExcerpt(string markdown, int maxLength = 220)
    {
        // Keep link text, drop images and formatting characters.
        var text = MarkdownSyntax().Replace(markdown, m => m.Groups[1].Success ? m.Groups[1].Value : " ");
        text = MultipleSpaces().Replace(text, " ").Trim();
        if (text.Length <= maxLength)
        {
            return text;
        }

        var cut = text[..maxLength];
        var lastSpace = cut.LastIndexOf(' ');
        return (lastSpace > maxLength / 2 ? cut[..lastSpace] : cut).TrimEnd() + "…";
    }

    public static List<string> NormalizeTags(IEnumerable<string>? tags) =>
        (tags ?? [])
            .Select(t => NormalizePersian(t).Trim().TrimStart('#'))
            .Where(t => t.Length is > 0 and <= 40)
            .Distinct(StringComparer.Create(CultureInfo.InvariantCulture, ignoreCase: true))
            .Take(10)
            .ToList();

    [GeneratedRegex("-{2,}")]
    private static partial Regex MultipleHyphens();

    [GeneratedRegex(@"\s+")]
    private static partial Regex MultipleSpaces();

    [GeneratedRegex(@"!\[[^\]]*\]\([^)]*\)|\[([^\]]*)\]\([^)]*\)|[#>*_`~\-]+|\|")]
    private static partial Regex MarkdownSyntax();
}
