using HomeStuff.Api.Data;
using Microsoft.EntityFrameworkCore;

namespace HomeStuff.Api.Checkout;

/// <summary>
/// Takes products from the stock and puts them back. Call both inside a transaction. Products are always
/// updated in the same order, which keeps two orders from waiting on each other.
/// </summary>
public static class Stock
{
    /// <returns>The first product that has too few pieces, or null when everything was taken.</returns>
    public static async Task<int?> Take(ShopDb db, IEnumerable<OrderItem> items, CancellationToken cancel)
    {
        foreach (var (productId, qty) in PerProduct(items))
        {
            // One statement checks and takes, so two customers cannot get the same last piece.
            var taken = await db.Products.Where(p => p.Id == productId && p.Stock >= qty)
                .ExecuteUpdateAsync(set => set.SetProperty(p => p.Stock, p => p.Stock - qty), cancel);
            if (taken == 0) return productId;
        }
        return null;
    }

    public static async Task PutBack(ShopDb db, IEnumerable<OrderItem> items, CancellationToken cancel)
    {
        foreach (var (productId, qty) in PerProduct(items))
        {
            await db.Products.Where(p => p.Id == productId)
                .ExecuteUpdateAsync(set => set.SetProperty(p => p.Stock, p => p.Stock + qty), cancel);
        }
    }

    private static IEnumerable<(int ProductId, int Qty)> PerProduct(IEnumerable<OrderItem> items) =>
        items.GroupBy(item => item.ProductId)
            .Select(group => (group.Key, group.Sum(item => item.Qty)))
            .OrderBy(item => item.Key);
}
