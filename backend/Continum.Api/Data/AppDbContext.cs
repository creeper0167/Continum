using Continum.Api.Models;
using Microsoft.EntityFrameworkCore;

namespace Continum.Api.Data;

public class AppDbContext(DbContextOptions<AppDbContext> options) : DbContext(options)
{
    public DbSet<Post> Posts => Set<Post>();

    public DbSet<AdminUser> AdminUsers => Set<AdminUser>();

    public DbSet<Therapist> Therapists => Set<Therapist>();

    public DbSet<Appointment> Appointments => Set<Appointment>();

    public DbSet<Client> Clients => Set<Client>();

    public DbSet<JournalEntry> JournalEntries => Set<JournalEntry>();

    public DbSet<TherapistNote> TherapistNotes => Set<TherapistNote>();

    public DbSet<SessionAttendance> SessionAttendances => Set<SessionAttendance>();

    public DbSet<SessionRecording> SessionRecordings => Set<SessionRecording>();

    public DbSet<SessionTranscript> SessionTranscripts => Set<SessionTranscript>();

    public DbSet<TranscriptSegment> TranscriptSegments => Set<TranscriptSegment>();

    public DbSet<FeedPost> FeedPosts => Set<FeedPost>();

    public DbSet<FeedLike> FeedLikes => Set<FeedLike>();

    public DbSet<FeedComment> FeedComments => Set<FeedComment>();

    public DbSet<TherapistFollow> TherapistFollows => Set<TherapistFollow>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        modelBuilder.Entity<Post>(post =>
        {
            post.Property(p => p.Title).HasMaxLength(200);
            post.Property(p => p.Slug).HasMaxLength(220);
            post.Property(p => p.Excerpt).HasMaxLength(500);
            post.Property(p => p.AuthorName).HasMaxLength(100);
            post.Property(p => p.CoverImageUrl).HasMaxLength(500);
            post.HasIndex(p => p.Slug).IsUnique();
            post.HasIndex(p => new { p.IsPublished, p.PublishedAt });
        });

        modelBuilder.Entity<Therapist>(therapist =>
        {
            therapist.Property(t => t.FullName).HasMaxLength(100);
            therapist.Property(t => t.Slug).HasMaxLength(120);
            therapist.Property(t => t.Title).HasMaxLength(100);
            therapist.Property(t => t.ShortBio).HasMaxLength(300);
            therapist.Property(t => t.PhotoUrl).HasMaxLength(500);
            therapist.Property(t => t.Accent).HasMaxLength(20);
            therapist.Property(t => t.License).HasMaxLength(200);
            therapist.Property(t => t.RejectionReason).HasMaxLength(500);
            therapist.HasIndex(t => t.Slug).IsUnique();
            therapist.HasIndex(t => new { t.IsActive, t.DisplayOrder });
            therapist.OwnsMany(t => t.Schedule, schedule => schedule.ToJson());
            therapist.Property(t => t.LoginPhone).HasMaxLength(20);
            therapist.HasIndex(t => t.LoginPhone).IsUnique().HasFilter("\"LoginPhone\" IS NOT NULL");
        });

        modelBuilder.Entity<Appointment>(appointment =>
        {
            appointment.Property(a => a.ClientName).HasMaxLength(100);
            appointment.Property(a => a.ClientPhone).HasMaxLength(20);
            appointment.Property(a => a.Note).HasMaxLength(500);
            appointment.HasOne(a => a.Therapist)
                .WithMany()
                .HasForeignKey(a => a.TherapistId)
                .OnDelete(DeleteBehavior.Restrict);

            // One active appointment per therapist per start time; guards against double booking races.
            appointment.HasIndex(a => new { a.TherapistId, a.StartsAt })
                .IsUnique()
                .HasFilter($"\"Status\" <> {(int)AppointmentStatus.Cancelled}");
            appointment.HasIndex(a => new { a.Status, a.StartsAt });
            appointment.HasOne(a => a.Client)
                .WithMany()
                .HasForeignKey(a => a.ClientId)
                .OnDelete(DeleteBehavior.Restrict);
            appointment.HasIndex(a => new { a.ClientId, a.StartsAt });
        });

        modelBuilder.Entity<Client>(client =>
        {
            client.Property(c => c.FullName).HasMaxLength(100);
            client.Property(c => c.Phone).HasMaxLength(20);
            client.HasIndex(c => c.Phone).IsUnique();
        });

        modelBuilder.Entity<JournalEntry>(entry =>
        {
            entry.Property(e => e.Title).HasMaxLength(150);
            entry.Property(e => e.Content).HasMaxLength(20_000);
            entry.HasOne(e => e.Client)
                .WithMany()
                .HasForeignKey(e => e.ClientId)
                .OnDelete(DeleteBehavior.Cascade);
            entry.HasIndex(e => new { e.ClientId, e.CreatedAt });
        });

        modelBuilder.Entity<TherapistNote>(note =>
        {
            note.Property(n => n.Content).HasMaxLength(4_000);
            note.HasOne<Therapist>()
                .WithMany()
                .HasForeignKey(n => n.TherapistId)
                .OnDelete(DeleteBehavior.Cascade);
            note.HasOne(n => n.Client)
                .WithMany()
                .HasForeignKey(n => n.ClientId)
                .OnDelete(DeleteBehavior.Cascade);
            note.HasIndex(n => new { n.TherapistId, n.ClientId, n.CreatedAt });
        });

        modelBuilder.Entity<SessionAttendance>(attendance =>
        {
            attendance.Property(a => a.Role).HasMaxLength(20);
            attendance.HasOne<Appointment>()
                .WithMany()
                .HasForeignKey(a => a.AppointmentId)
                .OnDelete(DeleteBehavior.Cascade);
            attendance.HasIndex(a => new { a.AppointmentId, a.Role, a.JoinedAt });
        });

        modelBuilder.Entity<SessionRecording>(recording =>
        {
            recording.Property(r => r.Role).HasMaxLength(20);
            recording.Property(r => r.FilePath).HasMaxLength(500);
            recording.Property(r => r.Error).HasMaxLength(1000);
            recording.HasOne<Appointment>().WithMany().HasForeignKey(r => r.AppointmentId).OnDelete(DeleteBehavior.Cascade);
            recording.HasIndex(r => new { r.Status, r.CreatedAt });
            recording.HasIndex(r => r.AppointmentId);
        });

        modelBuilder.Entity<SessionTranscript>(transcript =>
        {
            transcript.HasKey(t => t.AppointmentId);
            transcript.Property(t => t.Error).HasMaxLength(1000);
            transcript.HasOne<Appointment>().WithOne().HasForeignKey<SessionTranscript>(t => t.AppointmentId).OnDelete(DeleteBehavior.Cascade);
            transcript.HasMany(t => t.Segments).WithOne().HasForeignKey(s => s.AppointmentId).OnDelete(DeleteBehavior.Cascade);
            transcript.HasIndex(t => t.Status);
        });

        modelBuilder.Entity<TranscriptSegment>(segment =>
        {
            segment.Property(s => s.Role).HasMaxLength(20);
            segment.Property(s => s.Text).HasMaxLength(4000);
            segment.HasIndex(s => new { s.AppointmentId, s.StartsAt });
        });

        modelBuilder.Entity<FeedPost>(post =>
        {
            post.Property(p => p.Text).HasMaxLength(3000);
            post.HasOne(p => p.Therapist).WithMany().HasForeignKey(p => p.TherapistId).OnDelete(DeleteBehavior.Cascade);
            post.HasMany(p => p.Likes).WithOne().HasForeignKey(l => l.FeedPostId).OnDelete(DeleteBehavior.Cascade);
            post.HasMany(p => p.Comments).WithOne().HasForeignKey(c => c.FeedPostId).OnDelete(DeleteBehavior.Cascade);
        });

        modelBuilder.Entity<FeedLike>(like =>
        {
            like.ToTable(t => t.HasCheckConstraint("CK_FeedLikes_OneOwner", "(\"TherapistId\" IS NULL) <> (\"ClientId\" IS NULL)"));
            like.HasOne<Therapist>().WithMany().HasForeignKey(l => l.TherapistId).OnDelete(DeleteBehavior.Cascade);
            like.HasOne<Client>().WithMany().HasForeignKey(l => l.ClientId).OnDelete(DeleteBehavior.Cascade);
            like.HasIndex(l => new { l.FeedPostId, l.TherapistId }).IsUnique().HasFilter("\"TherapistId\" IS NOT NULL");
            like.HasIndex(l => new { l.FeedPostId, l.ClientId }).IsUnique().HasFilter("\"ClientId\" IS NOT NULL");
        });

        modelBuilder.Entity<FeedComment>(comment =>
        {
            comment.Property(c => c.Text).HasMaxLength(1000);
            comment.HasOne(c => c.Therapist).WithMany().HasForeignKey(c => c.TherapistId).OnDelete(DeleteBehavior.Cascade);
        });

        modelBuilder.Entity<TherapistFollow>(follow =>
        {
            follow.ToTable(t => t.HasCheckConstraint("CK_TherapistFollows_OneFollower",
                "(\"FollowerTherapistId\" IS NULL) <> (\"FollowerClientId\" IS NULL)"));
            follow.HasOne(f => f.Therapist).WithMany().HasForeignKey(f => f.TherapistId).OnDelete(DeleteBehavior.Cascade);
            follow.HasOne(f => f.FollowerTherapist).WithMany().HasForeignKey(f => f.FollowerTherapistId).OnDelete(DeleteBehavior.Cascade);
            follow.HasOne<Client>().WithMany().HasForeignKey(f => f.FollowerClientId).OnDelete(DeleteBehavior.Cascade);
            follow.HasIndex(f => new { f.TherapistId, f.FollowerTherapistId }).IsUnique().HasFilter("\"FollowerTherapistId\" IS NOT NULL");
            follow.HasIndex(f => new { f.TherapistId, f.FollowerClientId }).IsUnique().HasFilter("\"FollowerClientId\" IS NOT NULL");
        });

        modelBuilder.Entity<AdminUser>(user =>
        {
            user.Property(u => u.Username).HasMaxLength(64);
            user.Property(u => u.DisplayName).HasMaxLength(100);
            user.HasIndex(u => u.Username).IsUnique();
        });
    }
}
