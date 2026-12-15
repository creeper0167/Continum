using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Continum.Api.Data.Migrations
{
    /// <inheritdoc />
    public partial class SocialFeed : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.CreateTable(
                name: "FeedPosts",
                columns: table => new
                {
                    Id = table.Column<int>(type: "INTEGER", nullable: false)
                        .Annotation("Sqlite:Autoincrement", true),
                    TherapistId = table.Column<int>(type: "INTEGER", nullable: false),
                    Text = table.Column<string>(type: "TEXT", maxLength: 3000, nullable: false),
                    Images = table.Column<string>(type: "TEXT", nullable: false),
                    Tags = table.Column<string>(type: "TEXT", nullable: false),
                    CreatedAt = table.Column<DateTime>(type: "TEXT", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_FeedPosts", x => x.Id);
                    table.ForeignKey(
                        name: "FK_FeedPosts_Therapists_TherapistId",
                        column: x => x.TherapistId,
                        principalTable: "Therapists",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "TherapistFollows",
                columns: table => new
                {
                    Id = table.Column<int>(type: "INTEGER", nullable: false)
                        .Annotation("Sqlite:Autoincrement", true),
                    TherapistId = table.Column<int>(type: "INTEGER", nullable: false),
                    FollowerTherapistId = table.Column<int>(type: "INTEGER", nullable: true),
                    FollowerClientId = table.Column<int>(type: "INTEGER", nullable: true),
                    CreatedAt = table.Column<DateTime>(type: "TEXT", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_TherapistFollows", x => x.Id);
                    table.CheckConstraint("CK_TherapistFollows_OneFollower", "(\"FollowerTherapistId\" IS NULL) <> (\"FollowerClientId\" IS NULL)");
                    table.ForeignKey(
                        name: "FK_TherapistFollows_Clients_FollowerClientId",
                        column: x => x.FollowerClientId,
                        principalTable: "Clients",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                    table.ForeignKey(
                        name: "FK_TherapistFollows_Therapists_FollowerTherapistId",
                        column: x => x.FollowerTherapistId,
                        principalTable: "Therapists",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                    table.ForeignKey(
                        name: "FK_TherapistFollows_Therapists_TherapistId",
                        column: x => x.TherapistId,
                        principalTable: "Therapists",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "FeedComments",
                columns: table => new
                {
                    Id = table.Column<int>(type: "INTEGER", nullable: false)
                        .Annotation("Sqlite:Autoincrement", true),
                    FeedPostId = table.Column<int>(type: "INTEGER", nullable: false),
                    TherapistId = table.Column<int>(type: "INTEGER", nullable: false),
                    Text = table.Column<string>(type: "TEXT", maxLength: 1000, nullable: false),
                    CreatedAt = table.Column<DateTime>(type: "TEXT", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_FeedComments", x => x.Id);
                    table.ForeignKey(
                        name: "FK_FeedComments_FeedPosts_FeedPostId",
                        column: x => x.FeedPostId,
                        principalTable: "FeedPosts",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                    table.ForeignKey(
                        name: "FK_FeedComments_Therapists_TherapistId",
                        column: x => x.TherapistId,
                        principalTable: "Therapists",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "FeedLikes",
                columns: table => new
                {
                    Id = table.Column<int>(type: "INTEGER", nullable: false)
                        .Annotation("Sqlite:Autoincrement", true),
                    FeedPostId = table.Column<int>(type: "INTEGER", nullable: false),
                    TherapistId = table.Column<int>(type: "INTEGER", nullable: true),
                    ClientId = table.Column<int>(type: "INTEGER", nullable: true),
                    CreatedAt = table.Column<DateTime>(type: "TEXT", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_FeedLikes", x => x.Id);
                    table.CheckConstraint("CK_FeedLikes_OneOwner", "(\"TherapistId\" IS NULL) <> (\"ClientId\" IS NULL)");
                    table.ForeignKey(
                        name: "FK_FeedLikes_Clients_ClientId",
                        column: x => x.ClientId,
                        principalTable: "Clients",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                    table.ForeignKey(
                        name: "FK_FeedLikes_FeedPosts_FeedPostId",
                        column: x => x.FeedPostId,
                        principalTable: "FeedPosts",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                    table.ForeignKey(
                        name: "FK_FeedLikes_Therapists_TherapistId",
                        column: x => x.TherapistId,
                        principalTable: "Therapists",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateIndex(
                name: "IX_FeedComments_FeedPostId",
                table: "FeedComments",
                column: "FeedPostId");

            migrationBuilder.CreateIndex(
                name: "IX_FeedComments_TherapistId",
                table: "FeedComments",
                column: "TherapistId");

            migrationBuilder.CreateIndex(
                name: "IX_FeedLikes_ClientId",
                table: "FeedLikes",
                column: "ClientId");

            migrationBuilder.CreateIndex(
                name: "IX_FeedLikes_FeedPostId_ClientId",
                table: "FeedLikes",
                columns: new[] { "FeedPostId", "ClientId" },
                unique: true,
                filter: "\"ClientId\" IS NOT NULL");

            migrationBuilder.CreateIndex(
                name: "IX_FeedLikes_FeedPostId_TherapistId",
                table: "FeedLikes",
                columns: new[] { "FeedPostId", "TherapistId" },
                unique: true,
                filter: "\"TherapistId\" IS NOT NULL");

            migrationBuilder.CreateIndex(
                name: "IX_FeedLikes_TherapistId",
                table: "FeedLikes",
                column: "TherapistId");

            migrationBuilder.CreateIndex(
                name: "IX_FeedPosts_TherapistId",
                table: "FeedPosts",
                column: "TherapistId");

            migrationBuilder.CreateIndex(
                name: "IX_TherapistFollows_FollowerClientId",
                table: "TherapistFollows",
                column: "FollowerClientId");

            migrationBuilder.CreateIndex(
                name: "IX_TherapistFollows_FollowerTherapistId",
                table: "TherapistFollows",
                column: "FollowerTherapistId");

            migrationBuilder.CreateIndex(
                name: "IX_TherapistFollows_TherapistId_FollowerClientId",
                table: "TherapistFollows",
                columns: new[] { "TherapistId", "FollowerClientId" },
                unique: true,
                filter: "\"FollowerClientId\" IS NOT NULL");

            migrationBuilder.CreateIndex(
                name: "IX_TherapistFollows_TherapistId_FollowerTherapistId",
                table: "TherapistFollows",
                columns: new[] { "TherapistId", "FollowerTherapistId" },
                unique: true,
                filter: "\"FollowerTherapistId\" IS NOT NULL");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "FeedComments");

            migrationBuilder.DropTable(
                name: "FeedLikes");

            migrationBuilder.DropTable(
                name: "TherapistFollows");

            migrationBuilder.DropTable(
                name: "FeedPosts");
        }
    }
}
