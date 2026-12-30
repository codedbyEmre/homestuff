using HomeStuff.Api.Data;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Options;

namespace HomeStuff.Api.Checkout;

/// <summary>
/// Follows a card payment from the order to its end.
///
/// The order comes first and holds its stock while the customer is on iyzico's page. Then iyzico is asked
/// what happened: when the customer returns, and every few minutes for those who never do. A paid order moves
/// on. An unpaid one is cancelled and its stock goes back.
///
/// A payment stays open until iyzico's page has expired, even when its order is already cancelled. If money
/// still arrives by then, it is given back.
/// </summary>
public class CardPayments(
    ShopDb db, Iyzico iyzico, IOptions<SiteOptions> site, TimeProvider clock, ILogger<CardPayments> log)
{
    /// <summary>iyzico's page works for 30 minutes. The rest is for a bank confirmation under way at the end.</summary>
    public static readonly TimeSpan PageLifetime = TimeSpan.FromMinutes(45);

    /// <summary>Until then, a payment without a token may still be getting its page.</summary>
    private static readonly TimeSpan OpeningTime = TimeSpan.FromMinutes(2);

    /// <summary>Opens iyzico's page for a saved order. When that fails, the order is cancelled.</summary>
    /// <param name="origin">Where the customer is shopping, to bring them back to the same address.</param>
    public async Task<bool> Start(
        Order order, string phone, string? visitorAddress, string? origin, CancellationToken cancel)
    {
        var siteUrl = site.Value.Known(origin);
        try
        {
            var page = await iyzico.Open(order, phone, visitorAddress, siteUrl, cancel);
            await db.CardPayments.Where(p => p.OrderId == order.Id).ExecuteUpdateAsync(set => set
                .SetProperty(p => p.Token, page.Token)
                .SetProperty(p => p.PageUrl, page.Url), cancel);
            return true;
        }
        catch (IyzicoException exception)
        {
            log.LogError(exception, "Order {Number} could not be paid by card.", order.Number);
            await Refresh(order.Id, giveUp: true, cancel);
            return false;
        }
    }

    /// <summary>Asks iyzico about an order's payment and acts on the answer. Safe to call at any time.</summary>
    /// <param name="giveUp">The customer is done with iyzico's page, so an unpaid order is cancelled now.</param>
    /// <exception cref="IyzicoException">There is no clear answer. Nothing has changed.</exception>
    public async Task Refresh(Guid orderId, bool giveUp, CancellationToken cancel)
    {
        var known = await db.CardPayments.AsNoTracking().SingleAsync(p => p.OrderId == orderId, cancel);
        if (known.State == CardPaymentState.Open)
        {
            var result = known.Token is null
                ? new PaymentResult(PaymentStanding.Unpaid)
                : await iyzico.Find(known.Token, orderId, cancel);
            known = await Settle(orderId, result, giveUp, cancel);
        }
        if (known.State == CardPaymentState.Returning) await GiveBack(known, cancel);
    }

    /// <summary>Payments that nobody may be waiting for any more.</summary>
    public Task<Guid[]> Unfinished(CancellationToken cancel)
    {
        var before = clock.GetUtcNow() - OpeningTime;
        return db.CardPayments
            .Where(p => p.State == CardPaymentState.Returning
                || (p.State == CardPaymentState.Open && p.CreatedAt < before))
            .OrderBy(p => p.CreatedAt).Select(p => p.OrderId).ToArrayAsync(cancel);
    }

    private async Task<CardPayment> Settle(Guid orderId, PaymentResult result, bool giveUp, CancellationToken cancel)
    {
        await using var transaction = await db.Database.BeginTransactionAsync(cancel);
        // The returning customer and the regular check can arrive together. The lock lets one of them act,
        // and the other one then sees that the payment is no longer open.
        var payment = (await db.CardPayments
            .FromSql($"""SELECT * FROM "CardPayments" WHERE "OrderId" = {orderId} FOR UPDATE""")
            .AsNoTracking().ToListAsync(cancel)).Single();
        if (payment.State != CardPaymentState.Open) return payment;

        db.ChangeTracker.Clear();
        db.Attach(payment);
        var order = await db.Orders.Include(o => o.Items).SingleAsync(o => o.Id == orderId, cancel);
        var now = clock.GetUtcNow();

        if (result.Standing == PaymentStanding.Unpaid)
        {
            var over = payment.CreatedAt + (payment.Token is null ? OpeningTime : PageLifetime) < now;
            var rejected = order.Status == OrderStatus.PaymentReview;
            if (over || rejected) payment.State = CardPaymentState.Unpaid;
            if (rejected || (order.Status == OrderStatus.AwaitingPayment && (giveUp || over)))
            {
                order.Status = OrderStatus.Cancelled;
                await Stock.PutBack(db, order.Items, cancel);
            }
        }
        else
        {
            payment.PaymentId = result.PaymentId;
            var matches = result.Amount == order.Total && result.Currency == Iyzico.Currency
                && result.OrderNumber == order.Number;
            if (!matches)
            {
                log.LogCritical("Payment {PaymentId} does not match order {Number}. Check it in the iyzico panel.",
                    result.PaymentId, order.Number);
            }

            if (order.Status == OrderStatus.Cancelled)
            {
                payment.State = CardPaymentState.Returning;
            }
            else
            {
                var paid = result.Standing == PaymentStanding.Paid && matches;
                if (paid) payment.State = CardPaymentState.Paid;
                order.Status = paid ? OrderStatus.BeingPacked : OrderStatus.PaymentReview;
                if (order.ConfirmedAt is null)
                {
                    order.ConfirmedAt = now;
                    await db.SavedCartItems.Where(i => i.CustomerId == order.CustomerId).ExecuteDeleteAsync(cancel);
                }
            }
        }

        await db.SaveChangesAsync(cancel);
        await transaction.CommitAsync(cancel);
        return payment;
    }

    private async Task GiveBack(CardPayment payment, CancellationToken cancel)
    {
        var done = await iyzico.Cancel(payment.PaymentId!, payment.OrderId, cancel);
        // Someone else may have returned it a moment ago, which is also why iyzico could refuse now.
        await db.CardPayments
            .Where(p => p.OrderId == payment.OrderId && p.State == CardPaymentState.Returning)
            .ExecuteUpdateAsync(set => set.SetProperty(p => p.State,
                done ? CardPaymentState.Returned : CardPaymentState.ReturnRefused), cancel);
        if (done) log.LogWarning("Payment {PaymentId} came after its order was cancelled. It is given back.", payment.PaymentId);
        else log.LogCritical("Payment {PaymentId} has to be given back in the iyzico panel.", payment.PaymentId);
    }
}

/// <summary>Finishes the payments of customers who closed the page or lost their connection.</summary>
public class PaymentSweeper(IServiceScopeFactory scopes, ILogger<PaymentSweeper> log) : BackgroundService
{
    protected override async Task ExecuteAsync(CancellationToken stopping)
    {
        using var timer = new PeriodicTimer(TimeSpan.FromMinutes(2));
        while (await timer.WaitForNextTickAsync(stopping))
        {
            try
            {
                await Sweep(scopes, log, stopping);
            }
            catch (Exception exception) when (exception is not OperationCanceledException)
            {
                log.LogError(exception, "Open card payments could not be checked. The next try is in two minutes.");
            }
        }
    }

    public static async Task Sweep(IServiceScopeFactory scopes, ILogger log, CancellationToken cancel)
    {
        Guid[] unfinished;
        await using (var scope = scopes.CreateAsyncScope())
        {
            unfinished = await scope.ServiceProvider.GetRequiredService<CardPayments>().Unfinished(cancel);
        }
        foreach (var orderId in unfinished)
        {
            await using var scope = scopes.CreateAsyncScope();
            try
            {
                await scope.ServiceProvider.GetRequiredService<CardPayments>().Refresh(orderId, giveUp: false, cancel);
            }
            catch (IyzicoException exception)
            {
                // One payment without a clear answer must not hold up the others.
                log.LogError(exception, "The payment of order {OrderId} is still open.", orderId);
            }
        }
    }
}
