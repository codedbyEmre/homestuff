using HomeStuff.Api.Checkout;
using HomeStuff.Api.Data;

namespace HomeStuff.Api.Tests;

/// <summary>src/lib/pricing.ts in the storefront has to give the same answers.</summary>
public class PricingTests
{
    [Theory]
    [InlineData(49.99, 0, ShippingMethod.Standard, 0, 5.90, 55.89)]
    [InlineData(50.00, 0, ShippingMethod.Standard, 0, 0, 50.00)]
    [InlineData(55.00, 10, ShippingMethod.Standard, 5.50, 5.90, 55.40)] // the discount drops it below 50
    [InlineData(60.00, 10, ShippingMethod.Standard, 6.00, 0, 54.00)]
    [InlineData(94.60, 0, ShippingMethod.Express, 0, 12.90, 107.50)]
    [InlineData(19.95, 10, ShippingMethod.Standard, 2.00, 5.90, 23.85)] // 1.995 rounds up
    public void Adds_up(
        decimal subtotal, int percent, ShippingMethod method, decimal discount, decimal shipping, decimal total) =>
        Assert.Equal(new Totals(subtotal, discount, shipping, total), Pricing.Compute(subtotal, percent, method));
}
