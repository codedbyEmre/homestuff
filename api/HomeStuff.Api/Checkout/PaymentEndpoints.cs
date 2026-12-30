using System.ComponentModel.DataAnnotations;
using System.Linq.Expressions;
using HomeStuff.Api.Data;
using Microsoft.AspNetCore.Http.HttpResults;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Options;

namespace HomeStuff.Api.Checkout;

/// <param name="Card">Whether customers can pay by card.</param>
/// <param name="CardTest">Card payments go to iyzico's test system, which takes no real money.</param>
public record PaymentOptions(bool Card, bool CardTest);

/// <summary>What iyzico hands the customer's browser on the way back to the shop.</summary>
public record PaymentReturn([Required, StringLength(200)] string Token);

/// <summary>The id a browser made for its order. Nobody else knows it, so it also works for guests.</summary>
public record PaymentLookup(Guid RequestId);

public static class PaymentEndpoints
{
    public static void MapPayments(this RouteGroupBuilder api)
    {
        api.MapGet("/payments/options", Options).WithName("getPaymentOptions");
        api.MapPost("/payments/return", Return).WithName("returnFromPayment").RequireRateLimiting(RateLimits.Forms);
        api.MapPost("/payments/check", Check).WithName("checkPayment").RequireRateLimiting(RateLimits.Forms);
        api.MapPost("/payments/abandon", Abandon).WithName("abandonPayment").RequireRateLimiting(RateLimits.Forms);
    }

    private static Ok<PaymentOptions> Options(IOptions<IyzicoOptions> iyzico) =>
        TypedResults.Ok(new PaymentOptions(iyzico.Value.Enabled, iyzico.Value.IsTest));

    private static async Task<Results<NoContent, NotFound, ProblemHttpResult>> Return(
        PaymentReturn input, ShopDb db, CardPayments payments, CancellationToken cancel)
    {
        var orderId = await Find(db, p => p.Token == input.Token, cancel);
        if (orderId is null) return TypedResults.NotFound();
        try
        {
            await payments.Refresh(orderId.Value, giveUp: true, cancel);
        }
        catch (IyzicoException)
        {
            return Unclear();
        }
        return TypedResults.NoContent();
    }

    private static async Task<Results<Ok<OrderView>, NotFound>> Check(
        PaymentLookup input, ShopDb db, CardPayments payments, ILogger<CardPayments> log, CancellationToken cancel)
    {
        var orderId = await Find(db, p => p.Order!.RequestId == input.RequestId, cancel);
        if (orderId is null) return TypedResults.NotFound();
        try
        {
            await payments.Refresh(orderId.Value, giveUp: false, cancel);
        }
        catch (IyzicoException exception)
        {
            log.LogWarning(exception, "A payment could not be checked. The customer sees what is known so far.");
        }
        return TypedResults.Ok(await OrderEndpoints.Show(db, orderId.Value, cancel));
    }

    private static async Task<Results<Ok<OrderView>, NotFound, ProblemHttpResult>> Abandon(
        PaymentLookup input, ShopDb db, CardPayments payments, CancellationToken cancel)
    {
        var orderId = await Find(db, p => p.Order!.RequestId == input.RequestId, cancel);
        if (orderId is null) return TypedResults.NotFound();
        try
        {
            await payments.Refresh(orderId.Value, giveUp: true, cancel);
        }
        catch (IyzicoException)
        {
            return Unclear();
        }
        return TypedResults.Ok(await OrderEndpoints.Show(db, orderId.Value, cancel));
    }

    private static Task<Guid?> Find(
        ShopDb db, Expression<Func<CardPayment, bool>> match, CancellationToken cancel) =>
        db.CardPayments.Where(match).Select(p => (Guid?)p.OrderId).SingleOrDefaultAsync(cancel);

    private static ProblemHttpResult Unclear() => Problems.Create("payment_unclear",
        "We cannot see yet whether your last payment went through. Try again in a minute.",
        StatusCodes.Status503ServiceUnavailable);
}
