using HomeStuff.Api.Data;
using Microsoft.AspNetCore.Http.HttpResults;
using Microsoft.EntityFrameworkCore;

namespace HomeStuff.Api.Catalog;

public record CategoryView(string Id, string Name);

public record ProductOption(string Label, string[] Values);

public record SpecView(string Label, string Value);

public record ProductView(
    string Slug, string Name, string Category, decimal Price, decimal? CompareAt, decimal Rating, int Reviews,
    string? Badge, bool IsNew, bool BestSeller, string Photo, double[]? Focus, double? Zoom, string[] MorePhotos,
    ProductOption? Option, string Blurb, string[] Features, SpecView[] Specs, int Stock);

public record CatalogView(CategoryView[] Categories, ProductView[] Products);

public static class CatalogEndpoints
{
    public static void MapCatalog(this RouteGroupBuilder api) => api.MapGet("/catalog", Get).WithName("getCatalog");

    /// <summary>Everything the shop sells. The storefront keeps a copy and filters it on its own.</summary>
    private static async Task<Ok<CatalogView>> Get(ShopDb db, CancellationToken cancel)
    {
        var categories = await db.Categories.OrderBy(c => c.Position)
            .Select(c => new CategoryView(c.Id, c.Name)).ToArrayAsync(cancel);
        var products = await db.Products.AsNoTracking().OrderBy(p => p.Position).ThenBy(p => p.Id).ToListAsync(cancel);
        return TypedResults.Ok(new CatalogView(categories, [.. products.Select(View)]));
    }

    private static ProductView View(Product p) => new(
        p.Slug, p.Name, p.CategoryId, p.Price, p.CompareAt, p.Rating, p.Reviews,
        p.Badge, p.IsNew, p.BestSeller, p.Photo, p.Focus, p.Zoom, p.MorePhotos,
        p.OptionLabel is null ? null : new ProductOption(p.OptionLabel, p.OptionValues),
        p.Blurb, p.Features, [.. p.Specs.Select(s => new SpecView(s.Label, s.Value))], p.Stock);
}
