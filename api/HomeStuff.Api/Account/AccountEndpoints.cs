using System.ComponentModel.DataAnnotations;
using System.Security.Claims;
using HomeStuff.Api.Checkout;
using HomeStuff.Api.Data;
using Microsoft.AspNetCore.Http.HttpResults;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;

namespace HomeStuff.Api.Account;

public record Register(
    [Required, StringLength(100)] string FirstName,
    [Required, StringLength(100)] string LastName,
    [Required, EmailAddress, StringLength(254)] string Email,
    [Required, StringLength(Passwords.MaxLength, MinimumLength = Passwords.MinLength)] string Password);

public record SignIn(
    [Required, StringLength(254)] string Email,
    [Required, StringLength(Passwords.MaxLength)] string Password);

/// <param name="Items">A List on purpose. The validation of .NET 10 does not look inside arrays.</param>
public record SaveCart([MaxLength(100), NoNulls] List<CartLine> Items);

public record SaveWishlist([MaxLength(200), NoNulls] string[] Slugs);

/// <param name="SignsInWith">Google, Apple, both or neither. Those with neither use their password.</param>
public record CustomerView(
    string FirstName, string LastName, string Email, DeliveryAddress? Address, string[] SignsInWith);

/// <summary>Who is visiting, with their saved cart and wishlist. The customer is null for guests.</summary>
public record Session(CustomerView? Customer, CartLine[] Cart, string[] Wishlist);

public static class AccountEndpoints
{
    public static Guid? CustomerId(this ClaimsPrincipal user) =>
        Guid.TryParse(user.FindFirstValue(ClaimTypes.NameIdentifier), out var id) ? id : null;

    public static void MapAccount(this RouteGroupBuilder api)
    {
        var account = api.MapGroup("/account");
        account.MapGet("/session", GetSession).WithName("getSession");
        account.MapPost("/register", Register).WithName("register").RequireRateLimiting(RateLimits.Forms);
        account.MapPost("/sign-in", SignIn).WithName("signIn").RequireRateLimiting(RateLimits.Forms);
        account.MapExternalSignIn();
        account.MapPost("/sign-out", SignOut).WithName("signOut");
        account.MapPut("/cart", SaveCart).WithName("saveCart").RequireAuthorization();
        account.MapPut("/wishlist", SaveWishlist).WithName("saveWishlist").RequireAuthorization();
    }

    private static async Task<Ok<Session>> GetSession(ShopDb db, ClaimsPrincipal user, CancellationToken cancel) =>
        TypedResults.Ok(await Load(db, user.CustomerId(), cancel));

    private static async Task<Session> Load(ShopDb db, Guid? customerId, CancellationToken cancel)
    {
        var customer = customerId is null
            ? null
            : await db.Users.AsNoTracking().SingleOrDefaultAsync(c => c.Id == customerId, cancel);
        if (customer is null) return new Session(null, [], []);

        var cart = await db.SavedCartItems.Where(i => i.CustomerId == customerId).OrderBy(i => i.Position)
            .Select(i => new CartLine(i.Product!.Slug, i.Option == "" ? null : i.Option, i.Qty)).ToArrayAsync(cancel);
        var wishlist = await db.SavedWishes.Where(w => w.CustomerId == customerId).OrderBy(w => w.Position)
            .Select(w => w.Product!.Slug).ToArrayAsync(cancel);
        var logins = await db.UserLogins.Where(l => l.UserId == customerId).OrderBy(l => l.LoginProvider)
            .Select(l => l.LoginProvider).ToArrayAsync(cancel);
        var address = customer.Address is { } a ? new DeliveryAddress(a.Street, a.City, a.Postcode, a.Country) : null;
        var view = new CustomerView(customer.FirstName, customer.LastName, customer.Email!, address, logins);
        return new Session(view, cart, wishlist);
    }

    private static async Task<Results<Ok<Session>, ProblemHttpResult>> Register(
        Register input, ShopDb db, UserManager<Customer> customers, SignInManager<Customer> signIn, CancellationToken cancel)
    {
        var email = input.Email.Trim().ToLowerInvariant();
        var customer = new Customer
        {
            FirstName = input.FirstName.Trim(),
            LastName = input.LastName.Trim(),
            Email = email,
            UserName = email,
        };
        var taken = Problems.Create("email_taken", "There is already an account with this email. Sign in instead, the way you did before.");
        try
        {
            var result = await customers.CreateAsync(customer, input.Password);
            if (!result.Succeeded)
            {
                return result.Errors.Any(error => error.Code.StartsWith("Duplicate", StringComparison.Ordinal))
                    ? taken
                    : Problems.Create("not_accepted", string.Join(' ', result.Errors.Select(error => error.Description)));
            }
        }
        catch (DbUpdateException exception) when (exception.IsDuplicate())
        {
            return taken;
        }

        await signIn.SignInAsync(customer, isPersistent: true);
        return TypedResults.Ok(await Load(db, customer.Id, cancel));
    }

    private static async Task<Results<Ok<Session>, ProblemHttpResult>> SignIn(
        SignIn input, ShopDb db, UserManager<Customer> customers, SignInManager<Customer> signIn, CancellationToken cancel)
    {
        var customer = await customers.FindByEmailAsync(input.Email.Trim());
        var result = customer is null
            ? SignInResult.Failed
            : await signIn.PasswordSignInAsync(customer, input.Password, isPersistent: true, lockoutOnFailure: true);
        if (result.Succeeded)
        {
            await ExternalSignIn.ConnectPending(customer!, customers, signIn);
            return TypedResults.Ok(await Load(db, customer!.Id, cancel));
        }

        return Problems.Create("sign_in_failed",
            "Email or password is wrong. After several wrong tries, wait five minutes before the next one.",
            StatusCodes.Status400BadRequest);
    }

    private static async Task<NoContent> SignOut(SignInManager<Customer> signIn)
    {
        await signIn.SignOutAsync();
        return TypedResults.NoContent();
    }

    /// <summary>Replaces the saved cart. Products that are no longer sold are left out.</summary>
    private static Task<NoContent> SaveCart(
        SaveCart input, ShopDb db, ClaimsPrincipal user, CancellationToken cancel) =>
        Replace(db, user, db.SavedCartItems.Where(i => i.CustomerId == user.CustomerId()),
            input.Items.Select(line => line.Slug),
            (customerId, productIds) => input.Items
                .Where(line => productIds.ContainsKey(line.Slug))
                .DistinctBy(line => (line.Slug, line.Option))
                .Select((line, index) => new SavedCartItem
                {
                    CustomerId = customerId,
                    ProductId = productIds[line.Slug],
                    Option = line.Option ?? "",
                    Qty = line.Qty,
                    Position = index,
                }),
            cancel);

    private static Task<NoContent> SaveWishlist(
        SaveWishlist input, ShopDb db, ClaimsPrincipal user, CancellationToken cancel) =>
        Replace(db, user, db.SavedWishes.Where(w => w.CustomerId == user.CustomerId()),
            input.Slugs,
            (customerId, productIds) => input.Slugs.Distinct()
                .Where(productIds.ContainsKey)
                .Select((slug, index) => new SavedWish
                {
                    CustomerId = customerId,
                    ProductId = productIds[slug],
                    Position = index,
                }),
            cancel);

    private static async Task<NoContent> Replace<T>(
        ShopDb db, ClaimsPrincipal user, IQueryable<T> old, IEnumerable<string> slugs,
        Func<Guid, Dictionary<string, int>, IEnumerable<T>> create, CancellationToken cancel) where T : class
    {
        var customerId = user.CustomerId()!.Value;
        var wanted = slugs.Distinct().ToArray();
        await using var transaction = await db.Database.BeginTransactionAsync(cancel);
        // Two open tabs may save at the same moment. The second waits here for the first.
        await db.Database.ExecuteSqlAsync($"""SELECT 1 FROM "Customers" WHERE "Id" = {customerId} FOR UPDATE""", cancel);
        var productIds = await db.Products.Where(p => wanted.Contains(p.Slug))
            .ToDictionaryAsync(p => p.Slug, p => p.Id, cancel);
        await old.ExecuteDeleteAsync(cancel);
        db.AddRange(create(customerId, productIds));
        await db.SaveChangesAsync(cancel);
        await transaction.CommitAsync(cancel);
        return TypedResults.NoContent();
    }
}
