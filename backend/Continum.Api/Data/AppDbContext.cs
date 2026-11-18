using Continum.Api.Models;
using Microsoft.EntityFrameworkCore;

namespace Continum.Api.Data;

public class AppDbContext(DbContextOptions<AppDbContext> options) : DbContext(options)
{
    public DbSet<Post> Posts => Set<Post>();

    public DbSet<AdminUser> AdminUsers => Set<AdminUser>();

    public DbSet<Therapist> Therapists => Set<Therapist>();

    public DbSet<Appointment> Appointments => Set<Appointment>();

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
            therapist.HasIndex(t => t.Slug).IsUnique();
            therapist.HasIndex(t => new { t.IsActive, t.DisplayOrder });
            therapist.OwnsMany(t => t.Schedule, schedule => schedule.ToJson());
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
        });

        modelBuilder.Entity<AdminUser>(user =>
        {
            user.Property(u => u.Username).HasMaxLength(64);
            user.Property(u => u.DisplayName).HasMaxLength(100);
            user.HasIndex(u => u.Username).IsUnique();
        });
    }
}
