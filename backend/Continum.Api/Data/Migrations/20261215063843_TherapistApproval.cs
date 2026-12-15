using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Continum.Api.Data.Migrations
{
    /// <inheritdoc />
    public partial class TherapistApproval : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<int>(
                name: "Approval",
                table: "Therapists",
                type: "INTEGER",
                nullable: false,
                defaultValue: 0);

            migrationBuilder.AddColumn<string>(
                name: "RejectionReason",
                table: "Therapists",
                type: "TEXT",
                maxLength: 500,
                nullable: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "Approval",
                table: "Therapists");

            migrationBuilder.DropColumn(
                name: "RejectionReason",
                table: "Therapists");
        }
    }
}
