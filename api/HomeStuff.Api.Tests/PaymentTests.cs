using System.Net;
using HomeStuff.Api.Account;
using HomeStuff.Api.Checkout;
using HomeStuff.Api.Data;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Logging.Abstractions;

namespace HomeStuff.Api.Tests;

public class PaymentTests(ShopFixture shop) : IClassFixture<ShopFixture>
{
    private static PlaceOrder CardOrder(decimal total, params CartLine[] items) => new(
        Guid.NewGuid(), $"{Guid.NewGuid():N}@example.com", "Alex", "Morgan",
        new DeliveryAddress("214 Maple Street", "Portland", "97205", "United States"),
        ShippingMethod.Standard, PaymentMethod.Card, "+905350000000", null, [.. items], total);

    private async Task<(PlaceOrder Input, OrderView Order, FakeIyzico.Page Page, string Slug)> Place(
        HttpClient? browser = null)
    {
        var slug = await shop.AddProduct(60m, 5);
        var input = CardOrder(120m, new CartLine(slug, null, 2));
        var order = await (await (browser ?? shop.Browser()).Post("/api/orders", input)).Read<OrderView>();
        return (input, order, shop.Iyzico.PageOf(order), slug);
    }

    /// <summary>What happens when iyzico sends the customer back to the shop.</summary>
    private Task<HttpResponseMessage> Return(OrderView order) =>
        shop.Browser().Post("/api/payments/return", new PaymentReturn(FakeIyzico.TokenOf(order)));

    private async Task<OrderView> Check(PlaceOrder input) =>
        await (await shop.Browser().Post("/api/payments/check", new PaymentLookup(input.RequestId))).Read<OrderView>();

    private Task Sweep() => PaymentSweeper.Sweep(
        shop.Services.GetRequiredService<IServiceScopeFactory>(), NullLogger.Instance, CancellationToken.None);

    private Task<int> MakeOlder(OrderView order, int minutes) => shop.WithDb(db => db.CardPayments
        .Where(p => p.Order!.Number == order.Number)
        .ExecuteUpdateAsync(set => set.SetProperty(p => p.CreatedAt, DateTimeOffset.UtcNow.AddMinutes(-minutes))));

    private Task<CardPaymentState> StateOf(OrderView order) => shop.WithDb(db =>
        db.CardPayments.Where(p => p.Order!.Number == order.Number).Select(p => p.State).SingleAsync());

    [Fact]
    public void Signature_matches_the_example_in_the_iyzico_docs() => Assert.Equal(
        "836c3a6c8db86c81043f2ca74edb13518b54a813f454f8dd762f0dd658610173",
        Iyzico.Sign("sandbox-qaIiLIxhjMgx3LSKIVvp6j17NunHOFtD",
            $"22416032:TRY:basketId:conversationId:{Iyzico.Plain(10.50m)}:{Iyzico.Plain(10.5m)}"));

    [Theory]
    [InlineData("10", "10")]
    [InlineData("10.00", "10")]
    [InlineData("10.510", "10.51")]
    [InlineData("0.90", "0.9")]
    [InlineData("1200", "1200")]
    public void Amounts_lose_their_trailing_zeros(string amount, string plain) =>
        Assert.Equal(plain, Iyzico.Plain(decimal.Parse(amount, System.Globalization.CultureInfo.InvariantCulture)));

    [Fact]
    public async Task Card_order_waits_for_its_payment_and_holds_the_stock()
    {
        var (input, order, page, slug) = await Place();

        Assert.Equal(OrderStatus.AwaitingPayment, order.Status);
        Assert.Equal(3, await shop.StockOf(slug));
        var request = page.Request;
        Assert.Equal(120m, request.GetProperty("price").GetDecimal());
        Assert.Equal(120m, request.GetProperty("paidPrice").GetDecimal());
        Assert.Equal("USD", request.GetProperty("currency").GetString());
        Assert.Equal(order.Number, request.GetProperty("basketId").GetString());
        Assert.Equal(1, request.GetProperty("forceThreeDS").GetInt32());
        Assert.Equal("https://shop.example/checkout/return", request.GetProperty("callbackUrl").GetString());
        Assert.Equal(input.Phone, request.GetProperty("buyer").GetProperty("gsmNumber").GetString());
        Assert.Equal(input.Email, request.GetProperty("buyer").GetProperty("email").GetString());
        // The id that lets a guest see the order must stay between the browser and the shop.
        Assert.DoesNotContain(input.RequestId.ToString(), request.ToString());
    }

    [Fact]
    public async Task Discount_and_shipping_are_part_of_what_the_card_is_charged()
    {
        var slug = await shop.AddProduct(20m, 5);
        var input = CardOrder(23.90m, new CartLine(slug, null, 1)) with { PromoCode = "WELCOME10" };
        var order = await (await shop.Browser().Post("/api/orders", input)).Read<OrderView>();
        var request = shop.Iyzico.PageOf(order).Request;
        Assert.Equal(20m, request.GetProperty("price").GetDecimal());
        Assert.Equal(23.90m, request.GetProperty("paidPrice").GetDecimal());

        shop.Iyzico.PageOf(order).PaymentStatus = "SUCCESS";
        await (await Return(order)).EnsureOk();
        Assert.Equal(OrderStatus.BeingPacked, (await Check(input)).Status);
    }

    [Fact]
    public async Task Paid_order_moves_on_and_takes_the_stock_once()
    {
        var (input, order, page, slug) = await Place();
        page.PaymentStatus = "SUCCESS";

        // The customer returns, reloads and the regular check runs, all at the same moment.
        await MakeOlder(order, 3);
        await Task.WhenAll(Return(order), Return(order), Check(input), Check(input), Sweep(), Sweep());

        var paid = await Check(input);
        Assert.Equal(OrderStatus.BeingPacked, paid.Status);
        Assert.Null(paid.PaymentUrl);
        Assert.Equal(CardPaymentState.Paid, await StateOf(order));
        Assert.Equal(3, await shop.StockOf(slug));
        Assert.Equal(0, page.Cancelled);
    }

    [Theory]
    [InlineData("FAILURE")]
    [InlineData(null)]
    public async Task Order_without_a_payment_is_cancelled_when_the_customer_returns(string? status)
    {
        var (input, order, page, slug) = await Place();
        page.PaymentStatus = status;

        await Task.WhenAll(Return(order), Return(order), Return(order));

        Assert.Equal(OrderStatus.Cancelled, (await Check(input)).Status);
        Assert.Equal(5, await shop.StockOf(slug));
    }

    [Fact]
    public async Task Looking_at_an_order_does_not_end_a_payment_under_way()
    {
        var (input, order, page, slug) = await Place();
        page.PaymentStatus = "INIT_THREEDS";

        var seen = await Check(input);

        Assert.Equal(OrderStatus.AwaitingPayment, seen.Status);
        Assert.Equal(order.PaymentUrl, seen.PaymentUrl);
        Assert.Equal(3, await shop.StockOf(slug));
    }

    [Fact]
    public async Task Same_request_sent_again_leads_to_the_same_page()
    {
        var (input, order, _, _) = await Place();
        var again = await (await shop.Browser().Post("/api/orders", input)).Read<OrderView>();
        Assert.Equal(order.PaymentUrl, again.PaymentUrl);
        Assert.Equal(1, shop.Iyzico.PagesFor(order.Number));
    }

    [Theory]
    [InlineData("https://second.example", "https://second.example/checkout/return")]
    [InlineData("https://elsewhere.example", "https://shop.example/checkout/return")]
    public async Task Customer_returns_to_the_address_they_shop_at_if_it_is_ours(string origin, string expected)
    {
        var browser = shop.Browser();
        browser.DefaultRequestHeaders.Add("Origin", origin);
        var (_, _, page, _) = await Place(browser);
        Assert.Equal(expected, page.Request.GetProperty("callbackUrl").GetString());
    }

    [Fact]
    public async Task Payment_stays_open_while_its_page_is_still_being_opened()
    {
        var (input, order, page, slug) = await Place();
        var token = FakeIyzico.TokenOf(order);
        Task SetToken(string? value) => shop.WithDb(db => db.CardPayments
            .Where(p => p.Order!.Number == order.Number)
            .ExecuteUpdateAsync(set => set.SetProperty(p => p.Token, value)));

        // Another tab asks, and even gives the order up, before iyzico has answered.
        await SetToken(null);
        Assert.Equal(OrderStatus.AwaitingPayment, (await Check(input)).Status);
        await (await shop.Browser().Post("/api/payments/abandon", new PaymentLookup(input.RequestId))).EnsureOk();
        Assert.Equal(CardPaymentState.Open, await StateOf(order));

        // The page opens after all, and the customer pays there.
        await SetToken(token);
        page.PaymentStatus = "SUCCESS";
        await MakeOlder(order, 3);
        await Sweep();
        Assert.Equal(CardPaymentState.Returned, await StateOf(order));
        Assert.Equal(5, await shop.StockOf(slug));
    }

    [Fact]
    public async Task Order_is_undone_when_the_payment_page_cannot_be_opened()
    {
        var slug = await shop.AddProduct(60m, 5);
        var input = CardOrder(60m, new CartLine(slug, null, 1));
        shop.Iyzico.Unreachable[input.Email] = true;

        var response = await shop.Browser().Post("/api/orders", input);

        Assert.Equal(HttpStatusCode.ServiceUnavailable, response.StatusCode);
        Assert.Equal("card_unavailable", await response.ProblemCode());
        Assert.Equal(5, await shop.StockOf(slug));
    }

    [Theory]
    [InlineData("offline")]
    [InlineData("50000")]
    [InlineData("1001")]
    [InlineData("forged")]
    public async Task Unclear_answer_changes_nothing_until_a_clear_one_comes(string trouble)
    {
        var (input, order, page, slug) = await Place();
        page.PaymentStatus = "SUCCESS";
        if (trouble == "offline") shop.Iyzico.Unreachable[FakeIyzico.TokenOf(order)] = true;
        else if (trouble == "forged") page.Forged = true;
        else page.CallError = trouble;

        Assert.Equal("payment_unclear", await (await Return(order)).ProblemCode());
        var abandon = await shop.Browser().Post("/api/payments/abandon", new PaymentLookup(input.RequestId));
        Assert.Equal("payment_unclear", await abandon.ProblemCode());
        // Even long after the page has expired.
        await MakeOlder(order, 600);
        await Sweep();
        Assert.Equal(OrderStatus.AwaitingPayment, (await Check(input)).Status);
        Assert.Equal(3, await shop.StockOf(slug));

        shop.Iyzico.Unreachable.TryRemove(FakeIyzico.TokenOf(order), out _);
        page.Forged = false;
        page.CallError = null;
        await Sweep();
        Assert.Equal(OrderStatus.BeingPacked, (await Check(input)).Status);
    }

    [Fact]
    public async Task Payment_counts_even_if_the_customer_never_returns()
    {
        var (input, order, page, _) = await Place();
        page.PaymentStatus = "SUCCESS";
        await MakeOlder(order, 3);
        await Sweep();
        Assert.Equal(CardPaymentState.Paid, await StateOf(order));
        Assert.Equal(OrderStatus.BeingPacked, (await Check(input)).Status);
    }

    [Fact]
    public async Task Unpaid_order_keeps_its_stock_only_while_the_page_works()
    {
        var (input, order, _, slug) = await Place();
        await MakeOlder(order, 40);
        await Sweep();
        Assert.Equal(OrderStatus.AwaitingPayment, (await Check(input)).Status);
        Assert.Equal(3, await shop.StockOf(slug));

        await MakeOlder(order, 46);
        await Sweep();
        await Sweep();
        Assert.Equal(OrderStatus.Cancelled, (await Check(input)).Status);
        Assert.Equal(CardPaymentState.Unpaid, await StateOf(order));
        Assert.Equal(5, await shop.StockOf(slug));
    }

    [Theory]
    [InlineData(false, CardPaymentState.Returned)]
    [InlineData(true, CardPaymentState.ReturnRefused)]
    public async Task Money_that_arrives_after_the_order_was_given_up_goes_back(bool refuses, CardPaymentState end)
    {
        var (input, order, page, slug) = await Place();
        var abandoned = await (await shop.Browser().Post("/api/payments/abandon", new PaymentLookup(input.RequestId)))
            .Read<OrderView>();
        Assert.Equal(OrderStatus.Cancelled, abandoned.Status);
        Assert.Equal(5, await shop.StockOf(slug));

        page.PaymentStatus = "SUCCESS";
        page.RefusesCancel = refuses;
        await MakeOlder(order, 3);
        await Sweep();
        await Sweep();

        Assert.Equal(1, page.Cancelled);
        Assert.Equal(end, await StateOf(order));
        Assert.Equal(OrderStatus.Cancelled, (await Check(input)).Status);
        Assert.Equal(5, await shop.StockOf(slug));
    }

    [Fact]
    public async Task Giving_up_an_order_that_is_already_paid_keeps_it()
    {
        var (input, _, page, _) = await Place();
        page.PaymentStatus = "SUCCESS";
        var order = await (await shop.Browser().Post("/api/payments/abandon", new PaymentLookup(input.RequestId)))
            .Read<OrderView>();
        Assert.Equal(OrderStatus.BeingPacked, order.Status);
    }

    [Theory]
    [InlineData(1, OrderStatus.BeingPacked, 3)]
    [InlineData(-1, OrderStatus.Cancelled, 5)]
    public async Task Payment_under_review_is_not_sent_before_the_answer(int decision, OrderStatus end, int stock)
    {
        var (input, order, page, slug) = await Place();
        page.PaymentStatus = "SUCCESS";
        page.FraudStatus = 0;
        await (await Return(order)).EnsureOk();
        await MakeOlder(order, 600);
        await Sweep();
        Assert.Equal(OrderStatus.PaymentReview, (await Check(input)).Status);
        Assert.Equal(3, await shop.StockOf(slug));

        page.FraudStatus = decision;
        await Sweep();
        Assert.Equal(end, (await Check(input)).Status);
        Assert.Equal(stock, await shop.StockOf(slug));
    }

    [Fact]
    public async Task Payment_with_another_amount_is_not_sent()
    {
        var (input, order, page, _) = await Place();
        page.PaymentStatus = "SUCCESS";
        page.PaidPrice = 1m;
        await Return(order);
        Assert.Equal(OrderStatus.PaymentReview, (await Check(input)).Status);
    }

    [Fact]
    public async Task Customer_sees_the_order_and_loses_the_cart_only_after_paying()
    {
        var browser = shop.Browser();
        var password = Guid.NewGuid().ToString();
        await (await browser.Post("/api/account/register",
            new Register("Alex", "Morgan", $"{Guid.NewGuid():N}@example.com", password))).EnsureOk();
        var inCart = await shop.AddProduct(10m, 5);
        await (await browser.Put("/api/account/cart", new { items = new[] { new CartLine(inCart, null, 1) } })).EnsureOk();
        var (_, order, page, _) = await Place(browser);

        Assert.Empty(await (await browser.GetAsync("/api/orders")).Read<OrderView[]>());
        Assert.Single((await (await browser.GetAsync("/api/account/session")).Read<Session>()).Cart);

        page.PaymentStatus = "SUCCESS";
        await (await Return(order)).EnsureOk();
        Assert.Single(await (await browser.GetAsync("/api/orders")).Read<OrderView[]>());
        Assert.Empty((await (await browser.GetAsync("/api/account/session")).Read<Session>()).Cart);
    }

    [Fact]
    public async Task Made_up_tokens_and_ids_lead_nowhere()
    {
        var browser = shop.Browser();
        Assert.Equal(HttpStatusCode.NotFound,
            (await browser.Post("/api/payments/return", new PaymentReturn("made-up"))).StatusCode);
        Assert.Equal(HttpStatusCode.NotFound,
            (await browser.Post("/api/payments/check", new PaymentLookup(Guid.NewGuid()))).StatusCode);
        Assert.Equal(HttpStatusCode.NotFound,
            (await browser.Post("/api/payments/abandon", new PaymentLookup(Guid.NewGuid()))).StatusCode);
    }

    [Theory]
    [InlineData(null)]
    [InlineData("0535 000 00 00")]
    [InlineData("+90 535 000 00 00")]
    public async Task Card_payment_needs_an_international_phone_number(string? phone)
    {
        var slug = await shop.AddProduct(60m, 5);
        var response = await shop.Browser().Post("/api/orders",
            CardOrder(60m, new CartLine(slug, null, 1)) with { Phone = phone });
        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
        Assert.Contains("phone", await response.Content.ReadAsStringAsync(), StringComparison.OrdinalIgnoreCase);
        Assert.Equal(5, await shop.StockOf(slug));
    }
}

public class ShopWithoutIyzico : ShopFixture
{
    protected override bool WithIyzico => false;
}

public class NoCardPaymentTests(ShopWithoutIyzico shop) : IClassFixture<ShopWithoutIyzico>
{
    [Fact]
    public async Task Without_keys_the_shop_offers_and_takes_no_card_payments()
    {
        var browser = shop.Browser();
        var options = await (await browser.GetAsync("/api/payments/options")).Read<PaymentOptions>();
        Assert.False(options.Card);

        var slug = await shop.AddProduct(60m, 5);
        var response = await browser.Post("/api/orders", new PlaceOrder(
            Guid.NewGuid(), "alex@example.com", "Alex", "Morgan",
            new DeliveryAddress("214 Maple Street", "Portland", "97205", "United States"),
            ShippingMethod.Standard, PaymentMethod.Card, "+905350000000", null, [new CartLine(slug, null, 1)], 60m));
        Assert.Equal("card_unavailable", await response.ProblemCode());
        Assert.Equal(5, await shop.StockOf(slug));
    }
}
