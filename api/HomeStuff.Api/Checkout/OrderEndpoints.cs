using System.ComponentModel.DataAnnotations;
using System.Linq.Expressions;
using System.Security.Claims;
using HomeStuff.Api.Account;
using HomeStuff.Api.Data;
using Microsoft.AspNetCore.Http.HttpResults;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Options;

namespace HomeStuff.Api.Checkout;

/// <summary>One product in a cart or an order. The option is set only for products that have options.</summary>
public record CartLine(
    [Required, StringLength(120)] string Slug,
    [StringLength(60)] string? Option,
    [Range(1, CartLine.MaxQty)] int Qty)
{
    public const int MaxQty = 10;
}

public record DeliveryAddress(
    [Required, StringLength(200)] string Street,
    [Required, StringLength(100)] string City,
    [Required, StringLength(20)] string Postcode,
    [Required, AllowedValues(
        "United States", "Canada", "United Kingdom", "Germany", "France", "Netherlands", "Türkiye")]
    string Country);

/// <param name="RequestId">Made by the browser once per checkout. Sending it again returns the same order.</param>
/// <param name="Phone">Only for card payments, where iyzico asks for it. The shop does not keep it.</param>
/// <param name="Items">A List on purpose. The validation of .NET 10 does not look inside arrays.</param>
/// <param name="ExpectedTotal">The total the customer saw. The order is refused when it is out of date.</param>
public record PlaceOrder(
    Guid RequestId,
    [Required, EmailAddress, StringLength(254)] string Email,
    [Required, StringLength(100)] string FirstName,
    [Required, StringLength(100)] string LastName,
    DeliveryAddress Address,
    ShippingMethod Shipping,
    PaymentMethod Payment,
    [RegularExpression(@"^\+[1-9][0-9]{7,14}$")] string? Phone,
    [StringLength(40)] string? PromoCode,
    [MinLength(1), MaxLength(100), NoNulls] List<CartLine> Items,
    decimal ExpectedTotal) : IValidatableObject
{
    public IEnumerable<ValidationResult> Validate(ValidationContext context)
    {
        if (Payment == PaymentMethod.Card && Phone is null)
        {
            yield return new ValidationResult("Card payments need a phone number.", [nameof(Phone)]);
        }
    }
}

public record OrderItemView(string Slug, string Name, string? Option, int Qty, decimal Price);

/// <param name="PaymentUrl">Where to pay by card. Only while the order waits for that.</param>
public record OrderView(
    string Number, DateTimeOffset Date, OrderStatus Status, string Email, string FirstName, string LastName,
    DeliveryAddress Address, ShippingMethod Shipping, PaymentMethod Payment, OrderItemView[] Items, Totals Totals,
    string? PaymentUrl);

public record PromoView(string Code, int Percent);

public static class OrderEndpoints
{
    private static readonly Expression<Func<Order, OrderView>> View = order => new OrderView(
        order.Number, order.CreatedAt, order.Status, order.Email, order.FirstName, order.LastName,
        new DeliveryAddress(order.Address.Street, order.Address.City, order.Address.Postcode, order.Address.Country),
        order.Shipping, order.Payment,
        order.Items.OrderBy(i => i.Id)
            .Select(i => new OrderItemView(i.Product!.Slug, i.Name, i.Option, i.Qty, i.UnitPrice)).ToArray(),
        new Totals(order.Subtotal, order.Discount, order.ShippingCost, order.Total),
        order.Status == OrderStatus.AwaitingPayment ? order.CardPayment!.PageUrl : null);

    public static Task<OrderView> Show(ShopDb db, Guid orderId, CancellationToken cancel) =>
        db.Orders.Where(o => o.Id == orderId).Select(View).SingleAsync(cancel);

    public static void MapOrders(this RouteGroupBuilder api)
    {
        api.MapPost("/orders", Place).WithName("placeOrder").RequireRateLimiting(RateLimits.Forms);
        api.MapGet("/orders", Mine).WithName("getOrders").RequireAuthorization();
        api.MapGet("/promos/{code}", FindPromo).WithName("getPromo").RequireRateLimiting(RateLimits.Forms);
    }

    private static async Task<Ok<OrderView[]>> Mine(ShopDb db, ClaimsPrincipal user, CancellationToken cancel)
    {
        var customerId = user.CustomerId();
        return TypedResults.Ok(await db.Orders.Where(o => o.CustomerId == customerId && o.ConfirmedAt != null)
            .OrderByDescending(o => o.CreatedAt).Select(View).ToArrayAsync(cancel));
    }

    private static async Task<Results<Ok<PromoView>, NotFound>> FindPromo(
        string code, ShopDb db, CancellationToken cancel)
    {
        var promo = await ActivePromo(db, code, cancel);
        return promo is null ? TypedResults.NotFound() : TypedResults.Ok(new PromoView(promo.Code, promo.Percent));
    }

    private static Task<PromoCode?> ActivePromo(ShopDb db, string code, CancellationToken cancel)
    {
        var wanted = code.Trim().ToUpperInvariant();
        return db.PromoCodes.AsNoTracking().SingleOrDefaultAsync(p => p.Code == wanted && p.Active, cancel);
    }

    private static async Task<Results<Ok<OrderView>, ProblemHttpResult>> Place(
        PlaceOrder input, ShopDb db, CardPayments payments, IOptions<IyzicoOptions> iyzico, ClaimsPrincipal user,
        HttpContext http, CancellationToken cancel)
    {
        var byCard = input.Payment == PaymentMethod.Card;
        var email = input.Email.Trim().ToLowerInvariant();
        var customerId = user.CustomerId();
        if (await Existing() is { } earlier) return earlier;
        if (byCard && !iyzico.Value.Enabled) return NoCardPayments();

        var slugs = input.Items.Select(line => line.Slug).Distinct().ToArray();
        var products = await db.Products.AsNoTracking()
            .Where(p => slugs.Contains(p.Slug)).ToDictionaryAsync(p => p.Slug, cancel);
        foreach (var line in input.Items)
        {
            var known = products.TryGetValue(line.Slug, out var product)
                && (product.OptionLabel is null ? line.Option is null : product.OptionValues.Contains(line.Option));
            if (!known)
            {
                return Problems.Create("unknown_product",
                    $"{product?.Name ?? "A product in your cart"} is no longer sold like this. Remove it and try again.");
            }
        }

        PromoCode? promo = null;
        if (!string.IsNullOrWhiteSpace(input.PromoCode))
        {
            promo = await ActivePromo(db, input.PromoCode, cancel);
            if (promo is null) return Problems.Create("promo_refused", "The promo code no longer works.");
            if (promo.FirstOrderOnly && await db.Orders.AnyAsync(o => o.Status != OrderStatus.Cancelled
                && (o.Email == email || (customerId != null && o.CustomerId == customerId)), cancel))
            {
                return Problems.Create("promo_refused", $"{promo.Code} is for first orders only.");
            }
        }

        var totals = Pricing.Compute(
            input.Items.Sum(line => products[line.Slug].Price * line.Qty), promo?.Percent ?? 0, input.Shipping);
        if (totals.Total != input.ExpectedTotal)
        {
            return Problems.Create("total_changed",
                "Prices changed while you were shopping. Check the new total and place the order again.");
        }

        var order = new Order
        {
            RequestId = input.RequestId,
            CustomerId = customerId,
            Email = email,
            FirstName = input.FirstName.Trim(),
            LastName = input.LastName.Trim(),
            Address = NewAddress(),
            Shipping = input.Shipping,
            Payment = input.Payment,
            Status = byCard ? OrderStatus.AwaitingPayment : OrderStatus.BeingPacked,
            ConfirmedAt = byCard ? null : DateTimeOffset.UtcNow,
            CardPayment = byCard ? new CardPayment() : null,
            PromoCode = promo?.Code,
            Subtotal = totals.Subtotal,
            Discount = totals.Discount,
            ShippingCost = totals.Shipping,
            Total = totals.Total,
            Items =
            [
                .. input.Items.Select(line => new OrderItem
                {
                    ProductId = products[line.Slug].Id,
                    Name = products[line.Slug].Name,
                    Option = line.Option,
                    UnitPrice = products[line.Slug].Price,
                    Qty = line.Qty,
                }),
            ],
        };

        await using var transaction = await db.Database.BeginTransactionAsync(cancel);
        if (await Stock.Take(db, order.Items, cancel) is { } shortOf)
        {
            var product = await db.Products.AsNoTracking().SingleAsync(p => p.Id == shortOf, cancel);
            return Problems.Create("out_of_stock", product.Stock == 0
                ? $"{product.Name} just sold out. Remove it and place the order again."
                : $"Only {product.Stock} left of {product.Name}. Lower the quantity and place the order again.");
        }
        db.Add(order);
        if (customerId is not null)
        {
            var customer = await db.Users.SingleAsync(c => c.Id == customerId, cancel);
            customer.Address = NewAddress();
            // Google and Apple do not always tell the name.
            if (customer.FirstName.Length == 0) customer.FirstName = order.FirstName;
            if (customer.LastName.Length == 0) customer.LastName = order.LastName;
            // With a card, the cart stays until the payment has arrived.
            if (!byCard) await db.SavedCartItems.Where(i => i.CustomerId == customerId).ExecuteDeleteAsync(cancel);
        }

        try
        {
            await db.SaveChangesAsync(cancel);
            await transaction.CommitAsync(cancel);
        }
        catch (DbUpdateException exception) when (exception.IsDuplicate())
        {
            // The same request arrived twice at the same moment. The other one won, so undo this one.
            await transaction.RollbackAsync(cancel);
            if (await Existing() is { } winner) return winner;
            return Problems.Create("already_placed",
                "This order is already placed, with another email address. Contact us to change it.");
        }

        if (byCard)
        {
            var saved = await db.Orders.AsNoTracking().Include(o => o.Items).ThenInclude(i => i.Product)
                .SingleAsync(o => o.Id == order.Id, cancel);
            var visitor = http.Connection.RemoteIpAddress;
            if (visitor is { IsIPv4MappedToIPv6: true }) visitor = visitor.MapToIPv4();
            var origin = http.Request.Headers.Origin.ToString();
            if (!await payments.Start(saved, input.Phone!, visitor?.ToString(), origin, cancel)) return NoCardPayments();
        }
        return TypedResults.Ok(await Show(db, order.Id, cancel));

        static ProblemHttpResult NoCardPayments() => Problems.Create("card_unavailable",
            "Card payment is not working right now. Try again in a few minutes, or pay on delivery.",
            StatusCodes.Status503ServiceUnavailable);

        async Task<Ok<OrderView>?> Existing()
        {
            var found = await db.Orders.Where(o => o.RequestId == input.RequestId && o.Email == email)
                .Select(View).SingleOrDefaultAsync(cancel);
            return found is null ? null : TypedResults.Ok(found);
        }

        Address NewAddress() => new()
        {
            Street = input.Address.Street.Trim(),
            City = input.Address.City.Trim(),
            Postcode = input.Address.Postcode.Trim(),
            Country = input.Address.Country,
        };
    }
}
