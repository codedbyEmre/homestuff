using System.Collections.Concurrent;
using System.Net;
using System.Text;
using System.Text.Json;
using HomeStuff.Api.Checkout;

namespace HomeStuff.Api.Tests;

/// <summary>
/// Answers like iyzico, in the formats of https://docs.iyzico.com. It refuses calls that are not signed
/// correctly, so the tests also cover the signing.
/// </summary>
public class FakeIyzico : HttpMessageHandler
{
    public const string ApiKey = "sandbox-test-key";
    public const string SecretKey = "sandbox-test-secret";

    /// <summary>A payment page. Tests set what the customer did there.</summary>
    public class Page
    {
        public required JsonElement Request { get; init; }
        /// <summary>SUCCESS, FAILURE or INIT_THREEDS. Null when no card was entered yet.</summary>
        public string? PaymentStatus { get; set; }
        public int FraudStatus { get; set; } = 1;
        public decimal? PaidPrice { get; set; }
        public bool Forged { get; set; }
        /// <summary>An error about the call itself, such as 50000 for too many calls.</summary>
        public string? CallError { get; set; }
        public string PaymentId { get; } = Random.Shared.Next(10_000_000, 99_999_999).ToString();
        public int Cancelled { get; set; }
        public bool RefusesCancel { get; set; }
    }

    private readonly ConcurrentDictionary<string, Page> pages = new();

    public Page PageOf(OrderView order) => pages[TokenOf(order)];
    public static string TokenOf(OrderView order) => order.PaymentUrl!.Split("token=")[1];
    public int PagesFor(string number) =>
        pages.Values.Count(page => page.Request.GetProperty("basketId").GetString() == number);

    /// <summary>Emails whose payment page cannot be opened, and tokens that cannot be looked up.</summary>
    public ConcurrentDictionary<string, bool> Unreachable { get; } = new();

    protected override async Task<HttpResponseMessage> SendAsync(HttpRequestMessage message, CancellationToken cancel)
    {
        var path = message.RequestUri!.AbsolutePath;
        var text = await message.Content!.ReadAsStringAsync(cancel);
        var random = message.Headers.GetValues("x-iyzi-rnd").Single();
        var expected = $"apiKey:{ApiKey}&randomKey:{random}&signature:{Iyzico.Sign(SecretKey, random + path + text)}";
        var sent = Encoding.UTF8.GetString(Convert.FromBase64String(message.Headers.Authorization!.Parameter!));
        if (message.Headers.Authorization.Scheme != "IYZWSv2" || sent != expected)
        {
            return Answer(new { status = "failure", errorCode = "1000", errorMessage = "invalid signature" });
        }

        var body = JsonDocument.Parse(text).RootElement;
        return path switch
        {
            "/payment/iyzipos/checkoutform/initialize/auth/ecom" => Open(body),
            "/payment/iyzipos/checkoutform/auth/ecom/detail" => Detail(body),
            "/payment/cancel" => Cancel(body),
            _ => new HttpResponseMessage(HttpStatusCode.NotFound),
        };
    }

    private HttpResponseMessage Open(JsonElement body)
    {
        if (Unreachable.ContainsKey(body.GetProperty("buyer").GetProperty("email").GetString()!))
        {
            throw new HttpRequestException("No route to iyzico.");
        }
        var items = body.GetProperty("basketItems").EnumerateArray().Sum(item => item.GetProperty("price").GetDecimal());
        if (items != body.GetProperty("price").GetDecimal())
        {
            return Answer(new { status = "failure", errorCode = "5062", errorMessage = "items do not add up" });
        }
        var token = Guid.NewGuid().ToString();
        pages[token] = new Page { Request = body };
        return Answer(new { status = "success", token, paymentPageUrl = $"https://pay.example?token={token}" });
    }

    private HttpResponseMessage Detail(JsonElement body)
    {
        var token = body.GetProperty("token").GetString()!;
        if (Unreachable.ContainsKey(token)) throw new HttpRequestException("No route to iyzico.");
        var page = pages[token];
        if (page.CallError is not null) return Answer(new { status = "failure", errorCode = page.CallError });
        if (page.PaymentStatus is null) return Answer(new { status = "failure", errorCode = "5122" });
        if (page.PaymentStatus == "FAILURE")
        {
            return Answer(new { status = "failure", errorCode = "10051", errorMessage = "Not sufficient funds" });
        }

        var price = page.Request.GetProperty("price").GetDecimal();
        var paidPrice = page.PaidPrice ?? page.Request.GetProperty("paidPrice").GetDecimal();
        var currency = page.Request.GetProperty("currency").GetString();
        var basketId = page.Request.GetProperty("basketId").GetString();
        var conversationId = body.GetProperty("conversationId").GetString();
        var signature = Iyzico.Sign(page.Forged ? "another-secret" : SecretKey, string.Join(':',
            page.PaymentStatus, page.PaymentId, currency, basketId, conversationId,
            Iyzico.Plain(paidPrice), Iyzico.Plain(price), token));
        return Answer(new
        {
            status = "success",
            paymentStatus = page.PaymentStatus,
            paymentId = page.PaymentId,
            fraudStatus = page.FraudStatus,
            price,
            paidPrice,
            currency,
            basketId,
            conversationId,
            token,
            signature,
        });
    }

    private HttpResponseMessage Cancel(JsonElement body)
    {
        var page = pages.Values.Single(p => p.PaymentId == body.GetProperty("paymentId").GetString());
        page.Cancelled++;
        return page.RefusesCancel || page.Cancelled > 1
            ? Answer(new { status = "failure", errorCode = "5093" })
            : Answer(new { status = "success", paymentId = page.PaymentId });
    }

    /// <summary>iyzico answers refusals with 200 as well.</summary>
    private static HttpResponseMessage Answer(object body) => new(HttpStatusCode.OK)
    {
        Content = new StringContent(JsonSerializer.Serialize(body), Encoding.UTF8, "application/json"),
    };
}
