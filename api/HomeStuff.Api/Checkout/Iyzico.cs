using System.Globalization;
using System.Security.Cryptography;
using System.Text;
using System.Text.Json;
using System.Text.Json.Serialization;
using HomeStuff.Api.Data;
using Microsoft.Extensions.Options;

namespace HomeStuff.Api.Checkout;

public class IyzicoOptions
{
    public string ApiKey { get; set; } = "";
    public string SecretKey { get; set; } = "";
    public string BaseUrl { get; set; } = "https://sandbox-api.iyzipay.com";

    /// <summary>Without keys the shop still works, with payment on delivery only.</summary>
    public bool Enabled => ApiKey.Length > 0 && SecretKey.Length > 0;

    /// <summary>Everything but the live address takes test cards only.</summary>
    public bool IsTest => new Uri(BaseUrl).Host != "api.iyzipay.com";
}

/// <summary>iyzico could not be reached, or gave an answer that says nothing certain about the payment.</summary>
public class IyzicoException(string message, Exception? inner = null) : Exception(message, inner);

public record PaymentPage(string Token, string Url);

public enum PaymentStanding { Unpaid, InReview, Paid }

public record PaymentResult(
    PaymentStanding Standing, string? PaymentId = null, decimal Amount = 0, string? Currency = null,
    string? OrderNumber = null);

/// <summary>
/// The three calls to iyzico that the shop needs (https://docs.iyzico.com). Customers type their card on
/// iyzico's own page, so card numbers never pass through here.
/// </summary>
public class Iyzico(HttpClient http, IOptions<IyzicoOptions> options)
{
    /// <summary>The shop's prices are in US dollars.</summary>
    public const string Currency = "USD";

    private const string CheckoutForm = "/payment/iyzipos/checkoutform";

    private static readonly JsonSerializerOptions Json = new(JsonSerializerDefaults.Web)
    {
        DefaultIgnoreCondition = JsonIgnoreCondition.WhenWritingNull,
    };

    private readonly IyzicoOptions options = options.Value;

    /// <summary>Opens a payment page for an order whose items include their products.</summary>
    public async Task<PaymentPage> Open(
        Order order, string phone, string? visitorAddress, string siteUrl, CancellationToken cancel)
    {
        var name = $"{order.FirstName} {order.LastName}";
        var address = new
        {
            ContactName = name,
            Address = order.Address.Street,
            order.Address.City,
            order.Address.Country,
            ZipCode = order.Address.Postcode,
        };
        var answer = await Send<OpenAnswer>($"{CheckoutForm}/initialize/auth/ecom", new
        {
            Locale = "en",
            ConversationId = order.Id.ToString(),
            BasketId = order.Number,
            PaymentGroup = "PRODUCT",
            // Price has to match the items. PaidPrice is what the card is charged, after discount and shipping.
            Price = order.Subtotal,
            PaidPrice = order.Total,
            Currency,
            EnabledInstallments = new[] { 1 },
            ForceThreeDS = 1,
            CallbackUrl = $"{siteUrl}/checkout/return",
            GoBackUrl = $"{siteUrl}/checkout",
            Buyer = new
            {
                Id = (order.CustomerId ?? order.Id).ToString(),
                Name = order.FirstName,
                Surname = order.LastName,
                // iyzico asks for a national id. Its own shop plugins send this stand-in when the shop has none.
                IdentityNumber = "11111111111",
                order.Email,
                GsmNumber = phone,
                RegistrationAddress = order.Address.Street,
                order.Address.City,
                order.Address.Country,
                ZipCode = order.Address.Postcode,
                Ip = visitorAddress,
            },
            ShippingAddress = address,
            BillingAddress = address,
            BasketItems = order.Items.Select(item => new
            {
                Id = item.ProductId.ToString(CultureInfo.InvariantCulture),
                Name = item.Qty == 1 ? item.Name : $"{item.Name} x {item.Qty}",
                Category1 = item.Product!.CategoryId,
                ItemType = "PHYSICAL",
                Price = item.UnitPrice * item.Qty,
            }),
        }, cancel);

        return answer is { Status: "success", Token: not null, PaymentPageUrl: not null }
            ? new PaymentPage(answer.Token, answer.PaymentPageUrl)
            : throw Refused("open a payment page", answer);
    }

    /// <summary>What became of a payment page. This is the only source the shop trusts.</summary>
    public async Task<PaymentResult> Find(string token, Guid orderId, CancellationToken cancel)
    {
        var answer = await Send<ResultAnswer>(
            $"{CheckoutForm}/auth/ecom/detail",
            new { Locale = "en", ConversationId = orderId.ToString(), Token = token }, cancel);

        if (answer is not { Status: "success", PaymentStatus: "SUCCESS", PaymentId: not null })
        {
            // Codes from 5000 to 49999 are about this payment, such as a declined card. The others are about
            // the call itself, such as a wrong key or too many calls, and leave the payment an open question.
            var certain = answer.PaymentStatus is not null
                || (int.TryParse(answer.ErrorCode, out var code) && code is >= 5000 and < 50000);
            return certain ? new PaymentResult(PaymentStanding.Unpaid) : throw Refused("look up a payment", answer);
        }

        var signed = Sign(options.SecretKey, string.Join(':',
            answer.PaymentStatus, answer.PaymentId, answer.Currency, answer.BasketId, answer.ConversationId,
            Plain(answer.PaidPrice), Plain(answer.Price), answer.Token));
        if (!CryptographicOperations.FixedTimeEquals(
            Encoding.UTF8.GetBytes(signed), Encoding.UTF8.GetBytes(answer.Signature ?? "")))
        {
            throw new IyzicoException($"The signature of payment {answer.PaymentId} does not match.");
        }

        var standing = answer.FraudStatus switch
        {
            1 => PaymentStanding.Paid,
            -1 => PaymentStanding.Unpaid,
            _ => PaymentStanding.InReview,
        };
        return new PaymentResult(standing, answer.PaymentId, answer.PaidPrice, answer.Currency, answer.BasketId);
    }

    /// <summary>Gives the whole amount back. iyzico allows this on the day of the payment.</summary>
    /// <returns>False when iyzico refuses, so that a person has to look at it.</returns>
    public async Task<bool> Cancel(string paymentId, Guid orderId, CancellationToken cancel)
    {
        var answer = await Send<Answer>("/payment/cancel",
            new { Locale = "en", ConversationId = orderId.ToString(), PaymentId = paymentId }, cancel);
        return answer.Status == "success";
    }

    private async Task<T> Send<T>(string path, object body, CancellationToken cancel) where T : Answer
    {
        var text = JsonSerializer.Serialize(body, Json);
        var random = Guid.NewGuid().ToString("N");
        using var request = new HttpRequestMessage(HttpMethod.Post, options.BaseUrl.TrimEnd('/') + path)
        {
            Content = new StringContent(text, Encoding.UTF8, "application/json"),
        };
        request.Headers.Add("x-iyzi-rnd", random);
        request.Headers.Authorization = new("IYZWSv2", Convert.ToBase64String(Encoding.UTF8.GetBytes(
            $"apiKey:{options.ApiKey}&randomKey:{random}&signature:{Sign(options.SecretKey, random + path + text)}")));

        try
        {
            using var response = await http.SendAsync(request, cancel);
            // iyzico explains its refusals in the body, whatever the status code is.
            return await response.Content.ReadFromJsonAsync<T>(Json, cancel)
                ?? throw new IyzicoException("iyzico sent an empty answer.");
        }
        catch (Exception exception) when (exception is HttpRequestException or JsonException
            || (exception is OperationCanceledException && !cancel.IsCancellationRequested))
        {
            throw new IyzicoException($"iyzico did not give a usable answer at {path}.", exception);
        }
    }

    private static IyzicoException Refused(string what, Answer answer) =>
        new($"iyzico refused to {what}: {answer.ErrorCode} {answer.ErrorMessage}");

    public static string Sign(string secretKey, string text) => Convert.ToHexStringLower(
        HMACSHA256.HashData(Encoding.UTF8.GetBytes(secretKey), Encoding.UTF8.GetBytes(text)));

    /// <summary>10.50 becomes 10.5 and 10.00 becomes 10, as iyzico writes amounts in its signatures.</summary>
    public static string Plain(decimal amount) => amount.ToString("0.########", CultureInfo.InvariantCulture);

    private record Answer
    {
        public string? Status { get; init; }
        public string? ErrorCode { get; init; }
        public string? ErrorMessage { get; init; }
    }

    private record OpenAnswer : Answer
    {
        public string? Token { get; init; }
        public string? PaymentPageUrl { get; init; }
    }

    private record ResultAnswer : Answer
    {
        public string? PaymentStatus { get; init; }
        public string? PaymentId { get; init; }
        public int? FraudStatus { get; init; }
        public decimal Price { get; init; }
        public decimal PaidPrice { get; init; }
        public string? Currency { get; init; }
        public string? BasketId { get; init; }
        public string? ConversationId { get; init; }
        public string? Token { get; init; }
        public string? Signature { get; init; }
    }
}
