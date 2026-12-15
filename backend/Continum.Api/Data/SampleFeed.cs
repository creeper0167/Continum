using Continum.Api.Models;
using Continum.Api.Services;
using Microsoft.EntityFrameworkCore;

namespace Continum.Api.Data;

/// <summary>Feed posts, follows, likes and comments between the sample therapists, for local development and demos.</summary>
public static class SampleFeed
{
    private record Sample(string Author, double HoursAgo, string Text, string[] LikedBy, params (string Author, string Text)[] Comments);

    // Oldest first: the feed is ordered by id.
    private static readonly Sample[] Posts =
    [
        new("حمید نوری", 120,
            """
            فرسودگی شغلی یک‌شبه اتفاق نمی‌افتد. سه نشانه‌ای که زودتر از بقیه ظاهر می‌شوند:

            ۱. خستگی‌ای که با خواب آخر هفته برطرف نمی‌شود
            ۲. بی‌تفاوتی به کاری که قبلاً برایتان مهم بود
            ۳. تحریک‌پذیری با همکاران و خانواده

            اگر هر سه را دارید، وقت مرزبندی و استراحت واقعی است. #فرسودگی_شغلی #استرس
            """,
            ["دکتر سارا محمدی", "مریم احمدی"]),
        new("دکتر نیما کریمی", 74,
            """
            به والدین کودکان بیش‌فعال: دستورهای کوتاه و تک‌مرحله‌ای بهتر جواب می‌دهند.

            به جای «اتاقت را مرتب کن و مشق‌هایت را بنویس» بگویید «لطفاً کتاب‌ها را در قفسه بگذار». بعد از انجام، قدم بعدی را بگویید. #کودک #ADHD
            """,
            ["مریم احمدی"],
            ("مریم احمدی", "دقیقاً. همین روش در گفت‌وگوی زوج‌ها هم جواب می‌دهد: هر بار یک درخواست روشن.")),
        new("لیلا حسینی", 50,
            """
            بعد از یک تجربه آسیب‌زا، واکنش‌هایی مثل گوش‌به‌زنگ بودن یا مرور مداوم خاطره «ضعف» نیست؛ تلاش مغز برای محافظت از شماست.

            درمان کمک می‌کند این سیستم هشدار دوباره آرام بگیرد. #تروما #EMDR
            """,
            ["دکتر سارا محمدی", "دکتر علی رضایی", "حمید نوری"]),
        new("دکتر علی رضایی", 27,
            """
            اگر بیشتر از بیست دقیقه در تخت بیدار مانده‌اید، بلند شوید. در نور کم کاری آرام انجام دهید و وقتی خوابتان گرفت برگردید.

            هدف این است که مغز، تخت را با خواب پیوند بزند، نه با نگرانی. #بی‌خوابی #خواب
            """,
            ["حمید نوری"],
            ("دکتر سارا محمدی", "این توصیه ساده برای مراجعان مضطرب هم خیلی کمک‌کننده است.")),
        new("مریم احمدی", 9,
            """
            در دعواها به جای «تو هیچ‌وقت به من گوش نمی‌دهی» امتحان کنید: «وقتی وسط حرفم گوشی را برمی‌داری، احساس می‌کنم برایت مهم نیستم.»

            جمله اول حمله است، جمله دوم دعوت به گفت‌وگو. #زوج‌درمانی #خانواده
            """,
            ["دکتر سارا محمدی", "لیلا حسینی", "دکتر نیما کریمی"]),
        new("دکتر سارا محمدی", 3,
            """
            تمرین امروز برای لحظه‌های اضطراب: پنج چیز که می‌بینید، چهار چیز که لمس می‌کنید، سه صدا، دو بو و یک مزه را نام ببرید.

            این تمرین توجه را از فکرهای آینده به همین لحظه برمی‌گرداند. #اضطراب #ذهن‌آگاهی
            """,
            ["لیلا حسینی", "حمید نوری"],
            ("لیلا حسینی", "من هم در شروع جلسه‌های EMDR از همین تمرین استفاده می‌کنم.")),
    ];

    private static readonly (string Follower, string Followed)[] Follows =
    [
        ("دکتر سارا محمدی", "لیلا حسینی"), ("دکتر سارا محمدی", "مریم احمدی"), ("لیلا حسینی", "دکتر سارا محمدی"),
        ("حمید نوری", "دکتر سارا محمدی"), ("مریم احمدی", "دکتر نیما کریمی"), ("دکتر علی رضایی", "لیلا حسینی"),
    ];

    /// <summary>Skips anyone who isn't in the database (renamed or removed sample therapists).</summary>
    public static async Task SeedAsync(AppDbContext db)
    {
        var therapists = await db.Therapists.ToDictionaryAsync(t => t.Slug, t => t.Id);
        int? IdOf(string name) => therapists.TryGetValue(TextHelpers.Slugify(name), out var id) ? id : null;
        var now = DateTime.UtcNow;

        foreach (var sample in Posts)
        {
            if (IdOf(sample.Author) is not { } authorId) continue;

            var createdAt = now.AddHours(-sample.HoursAgo);
            var post = new FeedPost
            {
                TherapistId = authorId,
                Text = sample.Text,
                Tags = Feed.ParseTags(sample.Text),
                CreatedAt = createdAt,
            };
            foreach (var name in sample.LikedBy)
            {
                if (IdOf(name) is { } id)
                    post.Likes.Add(new FeedLike { TherapistId = id, CreatedAt = createdAt.AddMinutes(30) });
            }
            foreach (var (name, text) in sample.Comments)
            {
                if (IdOf(name) is { } id)
                    post.Comments.Add(new FeedComment { TherapistId = id, Text = text, CreatedAt = createdAt.AddMinutes(50) });
            }

            db.FeedPosts.Add(post);
            await db.SaveChangesAsync(); // one at a time, so ids follow the order above
        }

        if (!await db.TherapistFollows.AnyAsync())
        {
            foreach (var (follower, followed) in Follows)
            {
                if (IdOf(follower) is { } from && IdOf(followed) is { } to)
                    db.TherapistFollows.Add(new TherapistFollow { TherapistId = to, FollowerTherapistId = from, CreatedAt = now.AddDays(-6) });
            }
            await db.SaveChangesAsync();
        }
    }
}
