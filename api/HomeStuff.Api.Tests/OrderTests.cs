using System.Net;
using HomeStuff.Api.Catalog;
using HomeStuff.Api.Checkout;
using HomeStuff.Api.Data;
using Microsoft.EntityFrameworkCore;

namespace HomeStuff.Api.Tests;

public class OrderTests(ShopFixture shop) : IClassFixture<ShopFixture>
{
    private static readonly DeliveryAddress Home = new("214 Maple Street", "Portland", "97205", "United States");

    private static PlaceOrder Order(decimal total, params CartLine[] items) => new(
        Guid.NewGuid(), $"{Guid.NewGuid():N}@example.com", "Alex", "Morgan", Home,
        ShippingMethod.Standard, PaymentMethod.Delivery, null, null, [.. items], total);

    [Fact]
    public async Task Catalog_has_every_seeded_product_in_order()
    {
        var catalog = await (await shop.Browser().GetAsync("/api/catalog")).Read<CatalogView>();
        var seeded = catalog.Products.Where(p => !p.Slug.StartsWith("test-")).ToArray();
        Assert.Equal(6, catalog.Categories.Length);
        Assert.Equal(47, seeded.Length);
        Assert.All(seeded, product =>
        {
            Assert.NotEmpty(product.Specs);
            Assert.NotEmpty(product.Features);
            Assert.Contains(catalog.Categories, category => category.Id == product.Category);
        });
    }

    [Fact]
    public async Task Order_is_saved_priced_and_taken_from_stock()
    {
        var mug = await shop.AddProduct(16m, 5);
        var throwBlanket = await shop.AddProduct(54m, 9, "Cream", "Moss");
        var input = Order(86m, new(mug, null, 2), new(throwBlanket, "Moss", 1));

        var order = await (await shop.Browser().Post("/api/orders", input)).Read<OrderView>();

        Assert.Matches(@"^HS-\d{6}$", order.Number);
        Assert.Equal(OrderStatus.BeingPacked, order.Status);
        Assert.Equal(new Totals(86m, 0m, 0m, 86m), order.Totals);
        Assert.Equal([(mug, null, 2, 16m), (throwBlanket, "Moss", 1, 54m)],
            order.Items.Select(i => (i.Slug, i.Option, i.Qty, i.Price)));
        Assert.Equal(Home, order.Address);
        Assert.Equal(3, await shop.StockOf(mug));
        Assert.Equal(8, await shop.StockOf(throwBlanket));
    }

    [Fact]
    public async Task Order_with_an_outdated_total_is_refused()
    {
        var slug = await shop.AddProduct(20m, 5);
        var response = await shop.Browser().Post("/api/orders", Order(1m, new CartLine(slug, null, 1)));
        Assert.Equal(HttpStatusCode.Conflict, response.StatusCode);
        Assert.Equal("total_changed", await response.ProblemCode());
        Assert.Equal(5, await shop.StockOf(slug));
    }

    [Fact]
    public async Task Same_request_sent_many_times_makes_one_order()
    {
        var slug = await shop.AddProduct(60m, 10);
        var input = Order(60m, new CartLine(slug, null, 1));
        var browser = shop.Browser();

        var responses = await Task.WhenAll(Enumerable.Range(0, 8).Select(_ => browser.Post("/api/orders", input)));
        var orders = await Task.WhenAll(responses.Select(response => response.Read<OrderView>()));

        Assert.Single(orders.Select(order => order.Number).Distinct());
        Assert.Equal(9, await shop.StockOf(slug));
    }

    [Fact]
    public async Task Last_pieces_are_never_sold_twice()
    {
        var slug = await shop.AddProduct(60m, 5);
        var responses = await Task.WhenAll(Enumerable.Range(0, 12).Select(_ =>
            shop.Browser().Post("/api/orders", Order(60m, new CartLine(slug, null, 1)))));

        Assert.Equal(5, responses.Count(response => response.StatusCode == HttpStatusCode.OK));
        foreach (var refused in responses.Where(response => response.StatusCode != HttpStatusCode.OK))
        {
            Assert.Equal("out_of_stock", await refused.ProblemCode());
        }
        Assert.Equal(0, await shop.StockOf(slug));
    }

    [Fact]
    public async Task Running_out_of_one_product_keeps_the_stock_of_the_others()
    {
        var plenty = await shop.AddProduct(30m, 5);
        var scarce = await shop.AddProduct(30m, 1);
        var response = await shop.Browser().Post("/api/orders",
            Order(90m, new(plenty, null, 1), new(scarce, null, 2)));
        Assert.Equal("out_of_stock", await response.ProblemCode());
        Assert.Equal(5, await shop.StockOf(plenty));
    }

    [Fact]
    public async Task Two_options_of_a_product_share_its_stock()
    {
        var slug = await shop.AddProduct(30m, 3, "Black", "White");
        var response = await shop.Browser().Post("/api/orders",
            Order(120m, new(slug, "Black", 2), new(slug, "White", 2)));
        Assert.Equal("out_of_stock", await response.ProblemCode());
    }

    [Theory]
    [InlineData("Purple")]
    [InlineData(null)]
    public async Task Option_must_exist(string? option)
    {
        var slug = await shop.AddProduct(60m, 3, "Black", "White");
        var response = await shop.Browser().Post("/api/orders", Order(60m, new CartLine(slug, option, 1)));
        Assert.Equal("unknown_product", await response.ProblemCode());
    }

    [Fact]
    public async Task Welcome_code_works_for_the_first_order_only()
    {
        var slug = await shop.AddProduct(100m, 5);
        var input = Order(90m, new CartLine(slug, null, 1)) with { PromoCode = " welcome10 " };
        var order = await (await shop.Browser().Post("/api/orders", input)).Read<OrderView>();
        Assert.Equal(new Totals(100m, 10m, 0m, 90m), order.Totals);

        var again = await shop.Browser().Post("/api/orders",
            input with { RequestId = Guid.NewGuid(), Email = input.Email.ToUpperInvariant() });
        Assert.Equal("promo_refused", await again.ProblemCode());
    }

    [Fact]
    public async Task Incomplete_order_names_every_problem()
    {
        var input = Order(1m, new CartLine("anything", null, 11)) with
        {
            Email = "nope",
            FirstName = "",
            Address = Home with { Country = "Atlantis" },
        };
        var response = await shop.Browser().Post("/api/orders", input);
        var text = await response.Content.ReadAsStringAsync();
        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
        Assert.All(["email", "firstName", "country", "qty"],
            name => Assert.Contains(name, text, StringComparison.OrdinalIgnoreCase));
    }

    [Theory]
    [InlineData(-3)]
    [InlineData(0)]
    [InlineData(11)]
    public async Task Quantity_has_to_be_between_1_and_10(int qty)
    {
        var slug = await shop.AddProduct(10m, 50);
        var total = Pricing.Compute(10m * qty, 0, ShippingMethod.Standard).Total;
        var response = await shop.Browser().Post("/api/orders", Order(total, new CartLine(slug, null, qty)));
        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
        Assert.Equal(50, await shop.StockOf(slug));
    }

    [Theory]
    [InlineData("{}")]
    [InlineData("not json")]
    [InlineData("""{"items":null}""")]
    [InlineData("""
        {"requestId":"5f0c7a52-5a0c-4c39-9a51-0d0f0f0f0f0f","email":"a@example.com","firstName":"A","lastName":"B",
        "address":{"street":"a","city":"b","postcode":"c","country":"Canada"},"shipping":"standard","payment":"delivery","phone":null,"promoCode":null,
        "items":[null],"expectedTotal":1}
        """)]
    public async Task Unreadable_order_is_a_bad_request(string body)
    {
        var content = new StringContent(body, System.Text.Encoding.UTF8, "application/json");
        var response = await shop.Browser().PostAsync("/api/orders", content);
        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    }

    [Fact]
    public async Task Promo_lookup_ignores_case_and_rejects_unknown_codes()
    {
        var browser = shop.Browser();
        Assert.Equal(new PromoView("WELCOME10", 10), await (await browser.GetAsync("/api/promos/welcome10")).Read<PromoView>());
        Assert.Equal(HttpStatusCode.NotFound, (await browser.GetAsync("/api/promos/FREE")).StatusCode);
    }
}
