using Continum.Api.Models;
using Continum.Api.Services;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Options;

namespace Continum.Api.Data;

public static class DbSeeder
{
    public static async Task SeedAsync(IServiceProvider services, bool seedSamplePosts)
    {
        using var scope = services.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
        var hasher = scope.ServiceProvider.GetRequiredService<IPasswordHasher<AdminUser>>();
        var adminOptions = scope.ServiceProvider.GetRequiredService<IOptions<AdminSeedOptions>>().Value;
        var logger = scope.ServiceProvider.GetRequiredService<ILoggerFactory>().CreateLogger("DbSeeder");

        await db.Database.MigrateAsync();

        if (!await db.AdminUsers.AnyAsync())
        {
            if (string.IsNullOrWhiteSpace(adminOptions.Password))
            {
                logger.LogWarning("No admin account exists and Admin:Password is not configured; skipping admin seed.");
            }
            else
            {
                var admin = new AdminUser
                {
                    Username = adminOptions.Username.Trim().ToLowerInvariant(),
                    DisplayName = adminOptions.DisplayName,
                    CreatedAt = DateTime.UtcNow,
                };
                admin.PasswordHash = hasher.HashPassword(admin, adminOptions.Password);
                db.AdminUsers.Add(admin);
                await db.SaveChangesAsync();
                logger.LogInformation("Created admin account '{Username}'.", admin.Username);
            }
        }

        if (seedSamplePosts && !await db.Posts.AnyAsync())
        {
            db.Posts.AddRange(SamplePosts());
            await db.SaveChangesAsync();
            logger.LogInformation("Seeded sample blog posts.");
        }

        if (seedSamplePosts && !await db.Therapists.AnyAsync())
        {
            db.Therapists.AddRange(SampleTherapists());
            await db.SaveChangesAsync();
            logger.LogInformation("Seeded sample therapists.");
        }
    }

    /// <summary>Fictional therapists for local development.</summary>
    private static IEnumerable<Therapist> SampleTherapists()
    {
        var now = DateTime.UtcNow;
        var order = 0;

        Therapist Build(string name, string title, string shortBio, string[] specialties, int years, int? fee,
            bool online, bool inPerson, string accent, params (DayOfWeek Day, int From, int To)[] hours) => new()
        {
            FullName = name,
            Slug = TextHelpers.Slugify(name),
            Title = title,
            ShortBio = shortBio,
            Bio = $"{shortBio}\n\n## رویکرد درمانی\n\nدر جلسات، با همدلی و بر پایه روش‌های علمی، مسیر درمان را همراه با مراجع طراحی می‌کنم.",
            Specialties = [.. specialties],
            YearsOfExperience = years,
            SessionMinutes = 60,
            SessionFee = fee,
            OffersOnline = online,
            OffersInPerson = inPerson,
            Accent = accent,
            IsActive = true,
            DisplayOrder = order++,
            Schedule = hours.Select(h => new WorkingHours
            {
                Day = h.Day, Start = new TimeOnly(h.From, 0), End = new TimeOnly(h.To, 0),
            }).ToList(),
            CreatedAt = now,
            UpdatedAt = now,
        };

        yield return Build("دکتر سارا محمدی", "روان‌شناس بالینی",
            "متخصص درمان اضطراب و افسردگی با رویکرد شناختی‌رفتاری.",
            ["اضطراب", "افسردگی", "CBT"], 12, 900_000, true, true, "teal",
            (DayOfWeek.Saturday, 9, 13), (DayOfWeek.Monday, 14, 19), (DayOfWeek.Wednesday, 9, 13));

        yield return Build("دکتر علی رضایی", "روان‌پزشک",
            "ارزیابی و درمان اختلالات خلقی، اختلال دوقطبی و بی‌خوابی.",
            ["اختلالات خلقی", "بی‌خوابی"], 15, 1_200_000, true, false, "sky",
            (DayOfWeek.Sunday, 16, 20), (DayOfWeek.Tuesday, 16, 20));

        yield return Build("مریم احمدی", "مشاور خانواده و زوج",
            "همراهی زوج‌ها و خانواده‌ها برای گفت‌وگوی سالم‌تر و حل تعارض.",
            ["زوج‌درمانی", "خانواده", "تعارض"], 9, 750_000, true, true, "rose",
            (DayOfWeek.Saturday, 15, 20), (DayOfWeek.Sunday, 10, 14), (DayOfWeek.Tuesday, 10, 14));

        yield return Build("دکتر نیما کریمی", "روان‌شناس کودک و نوجوان",
            "کار با کودکان و نوجوانان در زمینه بیش‌فعالی، اضطراب و مشکلات تحصیلی.",
            ["کودک", "نوجوان", "ADHD"], 8, 800_000, false, true, "amber",
            (DayOfWeek.Monday, 9, 13), (DayOfWeek.Wednesday, 15, 19));

        yield return Build("لیلا حسینی", "درمانگر تروما",
            "درمان آسیب‌های روانی ناشی از تروما با رویکرد EMDR و ذهن‌آگاهی.",
            ["تروما", "EMDR", "ذهن‌آگاهی"], 11, 1_000_000, true, false, "violet",
            (DayOfWeek.Saturday, 10, 14), (DayOfWeek.Sunday, 17, 21), (DayOfWeek.Wednesday, 17, 21));

        yield return Build("حمید نوری", "مشاور سلامت روان",
            "مشاوره در زمینه مدیریت استرس، فرسودگی شغلی و مهارت‌های زندگی.",
            ["استرس", "فرسودگی شغلی"], 6, 600_000, true, true, "lime",
            (DayOfWeek.Sunday, 9, 13), (DayOfWeek.Monday, 17, 21), (DayOfWeek.Thursday, 9, 12));
    }

    private static IEnumerable<Post> SamplePosts()
    {
        var now = DateTime.UtcNow;

        yield return Build(
            "هوش مصنوعی چگونه به درمانگران کمک می‌کند؟",
            """
            درمانگران بخش بزرگی از وقت خود را صرف کارهای اداری می‌کنند: یادداشت‌برداری جلسات، تنظیم نوبت‌ها و پیگیری مراجعان. یک **دستیار هوشمند** می‌تواند این بار را سبک‌تر کند تا تمرکز اصلی روی خود مراجع بماند.

            ## کارهایی که دستیار هوشمند انجام می‌دهد

            - خلاصه‌سازی یادداشت‌های جلسه
            - یادآوری نوبت‌ها به مراجعان
            - پیشنهاد تمرین‌های بین جلسات بر اساس برنامه درمان

            ## چیزی که جایگزین نمی‌شود

            رابطه درمانی، همدلی و قضاوت بالینی همچنان کار درمانگر است. هوش مصنوعی ابزار است، نه درمانگر.

            > هدف ما این است که درمانگر زمان بیشتری برای گوش دادن داشته باشد.
            """,
            ["هوش مصنوعی", "درمانگران"],
            now.AddDays(-6));

        yield return Build(
            "پنج تمرین ساده برای کاهش اضطراب روزمره",
            """
            اضطراب بخشی طبیعی از زندگی است، اما وقتی زیاد شود کیفیت روزهای ما را پایین می‌آورد. این پنج تمرین را می‌توانید هر روز انجام دهید.

            ## ۱. تنفس جعبه‌ای

            چهار ثانیه دم، چهار ثانیه نگه داشتن، چهار ثانیه بازدم و چهار ثانیه مکث.

            ## ۲. نوشتن افکار

            هر شب پنج دقیقه افکار نگران‌کننده را روی کاغذ بیاورید.

            ## ۳. پیاده‌روی کوتاه

            ده دقیقه راه رفتن در فضای باز می‌تواند ذهن را آرام کند.

            ## ۴. محدود کردن اخبار

            زمان مشخصی برای خواندن اخبار در نظر بگیرید.

            ## ۵. صحبت با یک متخصص

            اگر اضطراب در زندگی روزمره اختلال ایجاد کرده، با یک درمانگر صحبت کنید.
            """,
            ["اضطراب", "سلامت روان"],
            now.AddDays(-3));

        yield return Build(
            "چه زمانی باید به روان‌درمانگر مراجعه کنیم؟",
            """
            بسیاری از افراد تا زمانی که مشکل خیلی جدی نشده، به درمانگر مراجعه نمی‌کنند. در حالی که مراجعه زودهنگام می‌تواند مسیر را کوتاه‌تر کند.

            ## نشانه‌هایی که نباید نادیده بگیرید

            1. تغییر محسوس در خواب یا اشتها
            2. از دست دادن علاقه به کارهایی که قبلاً لذت‌بخش بودند
            3. مشکل در روابط کاری یا خانوادگی
            4. احساس ناامیدی که چند هفته ادامه دارد

            مراجعه به درمانگر نشانه ضعف نیست؛ مراقبت از خود است.
            """,
            ["سلامت روان", "روان‌درمانی"],
            now.AddDays(-1));
    }

    private static Post Build(string title, string content, List<string> tags, DateTime publishedAt) => new()
    {
        Title = title,
        Slug = TextHelpers.Slugify(title),
        Content = content,
        Excerpt = TextHelpers.BuildExcerpt(content),
        Tags = tags,
        AuthorName = "تیم کانتینوم",
        IsPublished = true,
        ReadingTimeMinutes = TextHelpers.EstimateReadingMinutes(content),
        CreatedAt = publishedAt,
        UpdatedAt = publishedAt,
        PublishedAt = publishedAt,
    };
}
