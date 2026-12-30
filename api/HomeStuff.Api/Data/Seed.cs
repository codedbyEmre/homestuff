using System.Text.Json;
using Microsoft.EntityFrameworkCore;

namespace HomeStuff.Api.Data;

/// <summary>Fills an empty database with the catalogue. Leaves a database that has products alone.</summary>
public static class Seed
{
    private record Option(string Label, string[] Values);

    private record SeedProduct(
        string Slug, string Name, string Category, decimal Price, decimal? CompareAt, decimal Rating, int Reviews,
        string? Badge, bool IsNew, bool BestSeller, string Photo, double[]? Focus, double? Zoom, string[] MorePhotos,
        Option? Option, string Blurb, string[] Features, List<Spec> Specs, int Stock);

    private record Catalog(Category[] Categories, SeedProduct[] Products);

    public static async Task RunAsync(DbContext db, CancellationToken cancel)
    {
        if (await db.Set<Product>().AnyAsync(cancel)) return;

        await using var file = typeof(Seed).Assembly.GetManifestResourceStream("catalog.json")!;
        var catalog = (await JsonSerializer.DeserializeAsync<Catalog>(file, JsonSerializerOptions.Web, cancel))!;

        db.AddRange(catalog.Categories.Select((category, index) => new Category
        {
            Id = category.Id,
            Name = category.Name,
            Position = index,
        }));
        db.AddRange(catalog.Products.Select((p, index) => new Product
        {
            Slug = p.Slug,
            Name = p.Name,
            CategoryId = p.Category,
            Price = p.Price,
            CompareAt = p.CompareAt,
            Rating = p.Rating,
            Reviews = p.Reviews,
            Badge = p.Badge,
            IsNew = p.IsNew,
            BestSeller = p.BestSeller,
            Photo = p.Photo,
            Focus = p.Focus,
            Zoom = p.Zoom,
            MorePhotos = p.MorePhotos,
            OptionLabel = p.Option?.Label,
            OptionValues = p.Option?.Values ?? [],
            Blurb = p.Blurb,
            Features = p.Features,
            Specs = p.Specs,
            Stock = p.Stock,
            Position = index,
        }));
        db.Add(new PromoCode { Code = "WELCOME10", Percent = 10, FirstOrderOnly = true, Active = true });
        await db.SaveChangesAsync(cancel);
    }
}
