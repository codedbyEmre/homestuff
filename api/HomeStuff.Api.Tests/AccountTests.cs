using System.Net;
using HomeStuff.Api.Account;
using HomeStuff.Api.Checkout;
using HomeStuff.Api.Contact;
using HomeStuff.Api.Data;
using Microsoft.EntityFrameworkCore;

namespace HomeStuff.Api.Tests;

public class AccountTests(ShopFixture shop) : IClassFixture<ShopFixture>
{
    private static Register NewCustomer() =>
        new("Alex", "O'Brien", $"alex.o'brien+{Guid.NewGuid():N}@example.com", $"test {Guid.NewGuid():N}");

    [Fact]
    public async Task Cart_and_wishlist_follow_the_customer_to_another_browser()
    {
        var customer = NewCustomer();
        var phone = shop.Browser();
        var session = await (await phone.Post("/api/account/register", customer)).Read<Session>();
        Assert.Equal(customer.Email, session.Customer?.Email);

        CartLine[] cart = [new("stoneware-mug", null, 2), new("cable-knit-throw", "Cream", 1)];
        await (await phone.Put("/api/account/cart", new SaveCart([.. cart, new("gone", null, 1)]))).EnsureOk();
        await (await phone.Put("/api/account/wishlist", new SaveWishlist(["smart-led-bulb", "gone"]))).EnsureOk();

        var laptop = shop.Browser();
        var signIn = new SignIn(customer.Email.ToUpperInvariant(), customer.Password);
        session = await (await laptop.Post("/api/account/sign-in", signIn)).Read<Session>();
        Assert.Equal(cart, session.Cart);
        Assert.Equal(["smart-led-bulb"], session.Wishlist);

        await (await laptop.PostAsync("/api/account/sign-out", null)).EnsureOk();
        session = await (await laptop.GetAsync("/api/account/session")).Read<Session>();
        Assert.Null(session.Customer);
        Assert.Empty(session.Cart);
    }

    [Fact]
    public async Task Saving_from_two_tabs_at_once_works()
    {
        var browser = shop.Browser();
        await (await browser.Post("/api/account/register", NewCustomer())).EnsureOk();
        var saves = await Task.WhenAll(Enumerable.Range(1, 8).Select(qty =>
            browser.Put("/api/account/cart", new SaveCart([new("stoneware-mug", null, qty)]))));
        Assert.All(saves, response => Assert.Equal(HttpStatusCode.NoContent, response.StatusCode));
    }

    [Fact]
    public async Task Customers_see_only_their_own_orders()
    {
        var slug = await shop.AddProduct(60m, 5);
        var home = new DeliveryAddress("1 Main Street", "Austin", "73301", "United States");
        var customer = NewCustomer();
        var buyer = shop.Browser();
        await (await buyer.Post("/api/account/register", customer)).EnsureOk();
        await (await buyer.Put("/api/account/cart", new SaveCart([new(slug, null, 1)]))).EnsureOk();
        var placed = await (await buyer.Post("/api/orders", new PlaceOrder(
            Guid.NewGuid(), customer.Email, "Alex", "O'Brien", home, ShippingMethod.Express, PaymentMethod.Delivery, null, null,
            [new(slug, null, 1)], 72.90m))).Read<OrderView>();

        var mine = await (await buyer.GetAsync("/api/orders")).Read<OrderView[]>();
        Assert.Equal(placed.Number, Assert.Single(mine).Number);
        var session = await (await buyer.GetAsync("/api/account/session")).Read<Session>();
        Assert.Empty(session.Cart);
        Assert.Equal(home, session.Customer?.Address);

        var someoneElse = shop.Browser();
        await (await someoneElse.Post("/api/account/register", NewCustomer())).EnsureOk();
        Assert.Empty(await (await someoneElse.GetAsync("/api/orders")).Read<OrderView[]>());
    }

    [Fact]
    public async Task Guests_cannot_use_customer_pages()
    {
        var guest = shop.Browser();
        Assert.Equal(HttpStatusCode.Unauthorized, (await guest.GetAsync("/api/orders")).StatusCode);
        Assert.Equal(HttpStatusCode.Unauthorized, (await guest.Put("/api/account/cart", new SaveCart([]))).StatusCode);
    }

    [Fact]
    public async Task Email_can_be_registered_once()
    {
        var customer = NewCustomer();
        var responses = await Task.WhenAll(Enumerable.Range(0, 4).Select(_ =>
            shop.Browser().Post("/api/account/register", customer)));
        Assert.Single(responses, response => response.IsSuccessStatusCode);
        foreach (var refused in responses.Where(response => !response.IsSuccessStatusCode))
        {
            Assert.Equal("email_taken", await refused.ProblemCode());
        }
    }

    [Fact]
    public async Task Guessing_a_password_locks_the_account_for_a_while()
    {
        var customer = NewCustomer();
        await (await shop.Browser().Post("/api/account/register", customer)).EnsureOk();
        var guesser = shop.Browser();
        for (var attempt = 0; attempt < 5; attempt++)
        {
            var wrong = await guesser.Post("/api/account/sign-in", new SignIn(customer.Email, "wrong password"));
            Assert.Equal("sign_in_failed", await wrong.ProblemCode());
        }
        var right = await guesser.Post("/api/account/sign-in", new SignIn(customer.Email, customer.Password));
        Assert.Equal("sign_in_failed", await right.ProblemCode());
    }

    [Fact]
    public async Task Password_is_stored_as_a_hash_and_the_cookie_is_protected()
    {
        var customer = NewCustomer();
        var response = await shop.Browser().Post("/api/account/register", customer);
        var cookie = Assert.Single(response.Headers.GetValues("Set-Cookie"));
        Assert.All(["httponly", "secure", "samesite=strict"], flag => Assert.Contains(flag, cookie));
        var hash = await shop.WithDb(db => db.Users.Where(c => c.Email == customer.Email).Select(c => c.PasswordHash).SingleAsync());
        Assert.NotNull(hash);
        Assert.DoesNotContain(customer.Password, hash);
    }

    [Fact]
    public async Task Newsletter_and_messages_are_saved()
    {
        var email = $"{Guid.NewGuid():N}@example.com";
        var browser = shop.Browser();
        for (var time = 0; time < 2; time++)
        {
            var promo = await (await browser.Post("/api/newsletter", new Subscribe(email.ToUpperInvariant(), true))).Read<PromoView>();
            Assert.Equal("WELCOME10", promo.Code);
        }
        Assert.Equal(1, await shop.WithDb(db => db.Subscribers.CountAsync(s => s.Email == email)));
        Assert.Equal(HttpStatusCode.BadRequest,
            (await browser.Post("/api/newsletter", new Subscribe(email, false))).StatusCode);

        await (await browser.Post("/api/messages", new SendMessage("Alex", email, "A return", "How do I send it back?"))).EnsureOk();
        Assert.Equal(1, await shop.WithDb(db => db.ContactMessages.CountAsync(m => m.Email == email)));
    }
}

public class LimitedShop : ShopFixture
{
    protected override int FormsPerMinute => 3;
}

public class RateLimitTests(LimitedShop shop) : IClassFixture<LimitedShop>
{
    [Fact]
    public async Task Too_many_tries_in_a_minute_are_refused()
    {
        var browser = shop.Browser();
        var responses = await Task.WhenAll(Enumerable.Range(0, 5).Select(_ =>
            browser.Post("/api/account/sign-in", new SignIn("nobody@example.com", "wrong password"))));
        // A new minute may start in between, so at least one refusal is certain, but not exactly two.
        Assert.Contains(responses, response => response.StatusCode == HttpStatusCode.TooManyRequests);
        Assert.Equal(HttpStatusCode.OK, (await browser.GetAsync("/api/catalog")).StatusCode);
    }
}
