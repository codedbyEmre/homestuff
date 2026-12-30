using HomeStuff.Api.Data;

namespace HomeStuff.Api.Checkout;

public record Totals(decimal Subtotal, decimal Discount, decimal Shipping, decimal Total);

/// <summary>
/// What an order costs. The storefront shows the same sums before checkout (src/lib/pricing.ts),
/// but only the result from here counts.
/// </summary>
public static class Pricing
{
    public const decimal FreeShippingFrom = 50m;
    public const decimal StandardShipping = 5.90m;
    public const decimal ExpressShipping = 12.90m;

    public static Totals Compute(decimal subtotal, int percentOff, ShippingMethod method)
    {
        var discount = Math.Round(subtotal * percentOff / 100, 2, MidpointRounding.AwayFromZero);
        var goods = subtotal - discount;
        var shipping = method switch
        {
            ShippingMethod.Express => ExpressShipping,
            _ when goods >= FreeShippingFrom => 0m,
            _ => StandardShipping,
        };
        return new Totals(subtotal, discount, shipping, goods + shipping);
    }
}
