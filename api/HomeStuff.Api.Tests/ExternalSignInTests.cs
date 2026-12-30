using System.Net;
using System.Text.Json;
using HomeStuff.Api.Account;
using HomeStuff.Api.Checkout;
using HomeStuff.Api.Data;
using Microsoft.AspNetCore.WebUtilities;
using Microsoft.EntityFrameworkCore;
using static HomeStuff.Api.Tests.FakeProviders;

namespace HomeStuff.Api.Tests;

public class ExternalSignInTests(ShopFixture shop) : IClassFixture<ShopFixture>
{
    private static Person Someone(string? email = null) =>
        new(Guid.NewGuid().ToString("N"), email ?? $"{Guid.NewGuid():N}@example.com", true, "Robin", "O'Neil");

    /// <summary>The page that opens, taken apart. The visitor shops at the second address.</summary>
    private static async Task<(string Page, Dictionary<string, string> Query)> Leave(HttpClient browser, string provider)
    {
        var request = new HttpRequestMessage(HttpMethod.Post, $"/api/account/external/{provider}");
        request.Headers.Add("X-Forwarded-Host", "second.example");
        var url = new Uri((await (await browser.SendAsync(request)).Read<ExternalPage>()).Url);
        var query = QueryHelpers.ParseQuery(url.Query).ToDictionary(pair => pair.Key, pair => pair.Value.ToString());
        return (url.GetLeftPart(UriPartial.Path), query);
    }

    /// <summary>Comes back from Google or Apple the way their pages do, up to the first page of the shop.</summary>
    private static async Task<string> Return(HttpClient browser, string provider, Dictionary<string, string> answer)
    {
        var path = $"/api/account/external/{provider}/callback";
        var request = provider == "apple"
            ? new HttpRequestMessage(HttpMethod.Post, path) { Content = new FormUrlEncodedContent(answer) }
            : new HttpRequestMessage(HttpMethod.Get, QueryHelpers.AddQueryString(path, answer!));
        while (true)
        {
            request.Headers.Add("X-Forwarded-Host", "second.example");
            var response = await browser.SendAsync(request);
            Assert.Equal(HttpStatusCode.Redirect, response.StatusCode);
            var next = response.Headers.Location!.OriginalString;
            if (!next.StartsWith("/api/")) return next;
            request = new HttpRequestMessage(HttpMethod.Get, next);
        }
    }

    private async Task<string> Visit(HttpClient browser, string provider, Person person, bool firstTime = true)
    {
        var (_, query) = await Leave(browser, provider);
        var answer = new Dictionary<string, string>
        {
            ["state"] = query["state"],
            ["code"] = shop.Providers.Agree(person, query["redirect_uri"]),
        };
        if (provider == "apple" && firstTime && person.FirstName is not null)
        {
            answer["user"] = JsonSerializer.Serialize(new
            {
                name = new { firstName = person.FirstName, lastName = person.LastName },
                email = person.Email,
            });
        }
        return await Return(browser, provider, answer);
    }

    private static async Task<Session> SessionOf(HttpClient browser) =>
        await (await browser.GetAsync("/api/account/session")).Read<Session>();

    private Task<int> AccountsWith(string email) => shop.WithDb(db => db.Users.CountAsync(c => c.Email == email));

    [Theory]
    [InlineData("google", "https://accounts.google.com/o/oauth2/v2/auth")]
    [InlineData("apple", "https://appleid.apple.com/auth/authorize")]
    public async Task Leaves_for_the_right_page_and_returns_to_where_the_visitor_was(string provider, string expected)
    {
        var (page, query) = await Leave(shop.Browser(follow: false), provider);
        Assert.Equal(expected, page);
        Assert.Equal($"https://second.example/api/account/external/{provider}/callback", query["redirect_uri"]);
        Assert.Contains("email", query["scope"]);
        if (provider == "google") Assert.Equal("select_account", query["prompt"]);
        else Assert.Equal("form_post", query["response_mode"]);
    }

    [Fact]
    public async Task An_unknown_address_is_never_used_to_return_to()
    {
        var request = new HttpRequestMessage(HttpMethod.Post, "/api/account/external/google");
        request.Headers.Add("X-Forwarded-Host", "evil.example");
        var page = await (await shop.Browser().SendAsync(request)).Read<ExternalPage>();
        Assert.Contains(Uri.EscapeDataString("https://shop.example/api/"), page.Url);
        Assert.DoesNotContain("evil.example", page.Url);
    }

    [Theory]
    [InlineData("google", "Google")]
    [InlineData("apple", "Apple")]
    public async Task First_visit_creates_an_account_and_later_ones_open_it(string provider, string name)
    {
        var person = Someone();
        var phone = shop.Browser(follow: false);
        Assert.Equal($"/account?signed-in={provider}", await Visit(phone, provider, person));
        var customer = (await SessionOf(phone)).Customer!;
        Assert.Equal((person.Email, "Robin", "O'Neil"), (customer.Email, customer.FirstName, customer.LastName));
        Assert.Equal([name], customer.SignsInWith);
        await (await phone.Put("/api/account/cart", new SaveCart([new("stoneware-mug", null, 2)]))).EnsureOk();

        // Another address at Google or Apple is still the same person.
        var laptop = shop.Browser(follow: false);
        var later = person with { Email = $"new-{person.Email}" };
        Assert.Equal($"/account?signed-in={provider}", await Visit(laptop, provider, later, firstTime: false));
        var session = await SessionOf(laptop);
        Assert.Equal(person.Email, session.Customer!.Email);
        Assert.Equal("stoneware-mug", Assert.Single(session.Cart).Slug);
        Assert.Equal(1, await AccountsWith(person.Email!));
    }

    [Fact]
    public async Task An_account_with_a_password_asks_for_it_once()
    {
        var person = Someone();
        var password = $"test {Guid.NewGuid():N}";
        await (await shop.Browser().Post("/api/account/register", new Register("Robin", "O'Neil", person.Email!, password))).EnsureOk();

        var browser = shop.Browser(follow: false);
        Assert.Equal("/sign-in?provider=google&result=connect", await Visit(browser, "google", person));
        Assert.Null((await SessionOf(browser)).Customer);
        Assert.Equal("sign_in_failed",
            await (await browser.Post("/api/account/sign-in", new SignIn(person.Email!, "wrong password"))).ProblemCode());
        Assert.Equal("/sign-in?provider=google&result=connect", await Visit(shop.Browser(follow: false), "google", person));

        var session = await (await browser.Post("/api/account/sign-in", new SignIn(person.Email!, password))).Read<Session>();
        Assert.Equal(["Google"], session.Customer!.SignsInWith);
        Assert.Equal("/account?signed-in=google", await Visit(shop.Browser(follow: false), "google", person));
    }

    [Fact]
    public async Task A_waiting_login_is_never_connected_to_someone_elses_account()
    {
        var person = Someone();
        var other = Someone();
        var password = $"test {Guid.NewGuid():N}";
        foreach (var email in new[] { person.Email!, other.Email! })
        {
            await (await shop.Browser().Post("/api/account/register", new Register("Robin", "O'Neil", email, password))).EnsureOk();
        }
        var shared = shop.Browser(follow: false);
        await Visit(shared, "google", person);
        var session = await (await shared.Post("/api/account/sign-in", new SignIn(other.Email!, password))).Read<Session>();
        Assert.Empty(session.Customer!.SignsInWith);
        Assert.Equal("/sign-in?provider=google&result=connect", await Visit(shop.Browser(follow: false), "google", person));
    }

    [Fact]
    public async Task Google_and_Apple_with_the_same_address_open_the_same_account()
    {
        var person = Someone();
        await Visit(shop.Browser(follow: false), "google", person);
        var browser = shop.Browser(follow: false);
        Assert.Equal("/account?signed-in=apple", await Visit(browser, "apple", person with { Id = "other-id" + person.Id }));
        Assert.Equal(["Apple", "Google"], (await SessionOf(browser)).Customer!.SignsInWith);
        Assert.Equal(1, await AccountsWith(person.Email!));
    }

    [Theory]
    [InlineData("google")]
    [InlineData("apple")]
    public async Task Without_a_confirmed_address_there_is_no_account(string provider)
    {
        var person = Someone() with { Verified = false };
        var browser = shop.Browser(follow: false);
        Assert.Equal($"/sign-in?provider={provider}&result=no_email", await Visit(browser, provider, person));
        Assert.Equal($"/sign-in?provider={provider}&result=no_email", await Visit(browser, provider, person with { Email = null }));
        Assert.Null((await SessionOf(browser)).Customer);
        Assert.Equal(0, await AccountsWith(person.Email!));
    }

    [Theory]
    [InlineData("google", "access_denied", "cancelled")]
    [InlineData("apple", "user_cancelled_authorize", "cancelled")]
    [InlineData("google", "server_error", "failed")]
    public async Task Leaving_the_page_early_changes_nothing(string provider, string error, string result)
    {
        var browser = shop.Browser(follow: false);
        var (_, query) = await Leave(browser, provider);
        var back = await Return(browser, provider, new() { ["state"] = query["state"], ["error"] = error });
        Assert.Equal($"/sign-in?provider={provider}&result={result}", back);
        Assert.Null((await SessionOf(browser)).Customer);
    }

    [Theory]
    [InlineData("google")]
    [InlineData("apple")]
    public async Task An_answer_works_only_in_the_browser_that_asked_and_only_once(string provider)
    {
        var person = Someone();
        var asked = shop.Browser(follow: false);
        var (_, query) = await Leave(asked, provider);
        Dictionary<string, string> Answer() => new()
        {
            ["state"] = query["state"],
            ["code"] = shop.Providers.Agree(person, query["redirect_uri"]),
        };
        var failed = $"/sign-in?provider={provider}&result=failed";

        var tricked = shop.Browser(follow: false);
        Assert.Equal(failed, await Return(tricked, provider, Answer()));
        Assert.Null((await SessionOf(tricked)).Customer);
        Assert.Equal(failed, await Return(asked, provider, new() { ["state"] = "made-up", ["code"] = "made-up" }));

        var answer = Answer();
        Assert.Equal($"/account?signed-in={provider}", await Return(asked, provider, answer));
        Assert.Equal(failed, await Return(asked, provider, answer));
    }

    [Fact]
    public async Task An_answer_not_signed_by_Apple_is_refused()
    {
        var person = Someone() with { Forged = true };
        var browser = shop.Browser(follow: false);
        Assert.Equal("/sign-in?provider=apple&result=failed", await Visit(browser, "apple", person));
        Assert.Null((await SessionOf(browser)).Customer);
        Assert.Equal(0, await AccountsWith(person.Email!));
    }

    [Fact]
    public async Task A_missing_name_comes_from_the_first_order()
    {
        var person = Someone() with { FirstName = null, LastName = null };
        var browser = shop.Browser(follow: false);
        Assert.Equal("/account?signed-in=apple", await Visit(browser, "apple", person));
        Assert.Equal("", (await SessionOf(browser)).Customer!.FirstName);

        var slug = await shop.AddProduct(60m, 5);
        await (await browser.Post("/api/orders", new PlaceOrder(
            Guid.NewGuid(), person.Email!, "Sam", "Lee", new DeliveryAddress("1 Main Street", "Austin", "73301", "United States"),
            ShippingMethod.Express, PaymentMethod.Delivery, null, null, [new(slug, null, 1)], 72.90m))).EnsureOk();
        var customer = (await SessionOf(browser)).Customer!;
        Assert.Equal(("Sam", "Lee"), (customer.FirstName, customer.LastName));
    }

    [Fact]
    public async Task Opening_the_last_step_by_hand_leads_to_the_sign_in_page()
    {
        var response = await shop.Browser(follow: false).GetAsync("/api/account/external/finish");
        Assert.Equal("/sign-in", response.Headers.Location!.OriginalString);
        Assert.Equal(HttpStatusCode.NotFound, (await shop.Browser().PostAsync("/api/account/external/github", null)).StatusCode);
    }

    [Fact]
    public async Task An_account_without_a_password_cannot_be_opened_with_one()
    {
        var person = Someone();
        await Visit(shop.Browser(follow: false), "google", person);
        var guesser = shop.Browser();
        Assert.Equal("sign_in_failed",
            await (await guesser.Post("/api/account/sign-in", new SignIn(person.Email!, "any password"))).ProblemCode());
        Assert.Equal("email_taken",
            await (await guesser.Post("/api/account/register", new Register("A", "B", person.Email!, "any password"))).ProblemCode());
        Assert.Null((await SessionOf(guesser)).Customer);
    }
}

public class ShopWithoutKeys : ShopFixture
{
    protected override bool WithProviders => false;
}

public class ExternalSignInWithoutKeysTests(ShopWithoutKeys shop) : IClassFixture<ShopWithoutKeys>
{
    [Theory]
    [InlineData("google")]
    [InlineData("apple")]
    public async Task Says_that_it_is_not_set_up(string provider)
    {
        var response = await shop.Browser().PostAsync($"/api/account/external/{provider}", null);
        Assert.Equal(HttpStatusCode.Conflict, response.StatusCode);
        Assert.Equal("not_set_up", await response.ProblemCode());
    }
}
