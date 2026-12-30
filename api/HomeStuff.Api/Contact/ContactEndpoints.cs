using System.ComponentModel.DataAnnotations;
using HomeStuff.Api.Checkout;
using HomeStuff.Api.Data;
using Microsoft.AspNetCore.Http.HttpResults;
using Microsoft.EntityFrameworkCore;

namespace HomeStuff.Api.Contact;

public record Subscribe(
    [Required, EmailAddress, StringLength(254)] string Email,
    [AllowedValues(true, ErrorMessage = "Consent is needed to subscribe.")] bool Consent);

public record SendMessage(
    [Required, StringLength(100)] string Name,
    [Required, EmailAddress, StringLength(254)] string Email,
    [Required, AllowedValues("An order", "A return", "A product question", "Something else")] string Topic,
    [Required, StringLength(4000, MinimumLength = 10)] string Message);

public static class ContactEndpoints
{
    private const string WelcomeCode = "WELCOME10";

    public static void MapContact(this RouteGroupBuilder api)
    {
        api.MapPost("/newsletter", Subscribe).WithName("subscribe").RequireRateLimiting(RateLimits.Forms);
        api.MapPost("/messages", SendMessage).WithName("sendMessage").RequireRateLimiting(RateLimits.Forms);
    }

    /// <summary>Answers the same for new and known addresses, so nobody can test who is on the list.</summary>
    private static async Task<Results<Ok<PromoView>, NoContent>> Subscribe(
        Subscribe input, ShopDb db, CancellationToken cancel)
    {
        var email = input.Email.Trim().ToLowerInvariant();
        await db.Database.ExecuteSqlAsync(
            $"""INSERT INTO "Subscribers" ("Email", "CreatedAt") VALUES ({email}, now()) ON CONFLICT DO NOTHING""", cancel);
        var promo = await db.PromoCodes.Where(p => p.Code == WelcomeCode && p.Active)
            .Select(p => new PromoView(p.Code, p.Percent)).SingleOrDefaultAsync(cancel);
        return promo is null ? TypedResults.NoContent() : TypedResults.Ok(promo);
    }

    private static async Task<NoContent> SendMessage(SendMessage input, ShopDb db, CancellationToken cancel)
    {
        db.Add(new ContactMessage
        {
            Name = input.Name.Trim(),
            Email = input.Email.Trim(),
            Topic = input.Topic,
            Body = input.Message.Trim(),
        });
        await db.SaveChangesAsync(cancel);
        return TypedResults.NoContent();
    }
}
