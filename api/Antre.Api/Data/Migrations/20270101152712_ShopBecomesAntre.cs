using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Antre.Api.Data.Migrations
{
    /// <inheritdoc />
    public partial class ShopBecomesAntre : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "Badge",
                table: "Products");

            migrationBuilder.DropColumn(
                name: "BestSeller",
                table: "Products");

            migrationBuilder.DropColumn(
                name: "Rating",
                table: "Products");

            migrationBuilder.DropColumn(
                name: "Reviews",
                table: "Products");

            migrationBuilder.AlterColumn<string>(
                name: "Number",
                table: "Orders",
                type: "text",
                nullable: false,
                defaultValueSql: "'AN-' || nextval('\"OrderNumbers\"')",
                oldClrType: typeof(string),
                oldType: "text",
                oldDefaultValueSql: "'HS-' || nextval('\"OrderNumbers\"')");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<string>(
                name: "Badge",
                table: "Products",
                type: "text",
                nullable: true);

            migrationBuilder.AddColumn<bool>(
                name: "BestSeller",
                table: "Products",
                type: "boolean",
                nullable: false,
                defaultValue: false);

            migrationBuilder.AddColumn<decimal>(
                name: "Rating",
                table: "Products",
                type: "numeric(2,1)",
                precision: 2,
                scale: 1,
                nullable: false,
                defaultValue: 0m);

            migrationBuilder.AddColumn<int>(
                name: "Reviews",
                table: "Products",
                type: "integer",
                nullable: false,
                defaultValue: 0);

            migrationBuilder.AlterColumn<string>(
                name: "Number",
                table: "Orders",
                type: "text",
                nullable: false,
                defaultValueSql: "'HS-' || nextval('\"OrderNumbers\"')",
                oldClrType: typeof(string),
                oldType: "text",
                oldDefaultValueSql: "'AN-' || nextval('\"OrderNumbers\"')");
        }
    }
}
