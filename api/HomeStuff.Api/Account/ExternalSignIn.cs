using System.Security.Claims;
using System.Text.Json;
using AspNet.Security.OAuth.Apple;
using HomeStuff.Api.Data;
using Microsoft.AspNetCore.Authentication;
using Microsoft.AspNetCore.Authentication.Google;
using Microsoft.AspNetCore.Authentication.OAuth;
using Microsoft.AspNetCore.Http.HttpResults;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Options;

namespace HomeStuff.Api.Account;

/// <param name="Url">The page of Google or Apple to send the visitor to.</param>
public record ExternalPage(string Url);

/// <summary>
/// Signing in with Google or Apple.
///
/// The storefront asks for their page and sends the visitor there. They send the visitor back to the callback
/// address, where ASP.NET Core checks the answer and puts the result in a cookie that lasts a few minutes.
/// Finish then decides which account it opens.
///
/// An email address alone never opens an account that has a password. Anyone can register someone else's address
/// here, because the shop does not confirm it. So the password is asked for once, see ConnectPending.
/// </summary>
public static class ExternalSignIn
{
    private const string Root = "/api/account/external";
    private const string EmailVerified = "email_verified";

    /// <summary>The names that the storefront uses, and the ones that ASP.NET Core uses.</summary>
    private static readonly Dictionary<string, string> Schemes = new()
    {
        ["google"] = GoogleDefaults.AuthenticationScheme,
        ["apple"] = AppleAuthenticationDefaults.AuthenticationScheme,
    };

    /// <summary>Adds the ones that have keys. The others answer that they are not set up.</summary>
    public static void AddExternalSignIn(this AuthenticationBuilder authentication, IConfiguration config)
    {
        if (IsSet("Google:ClientId", "Google:ClientSecret"))
        {
            authentication.AddGoogle(google =>
            {
                google.ClientId = config["Google:ClientId"]!;
                google.ClientSecret = config["Google:ClientSecret"]!;
                google.ClaimActions.MapJsonKey(EmailVerified, EmailVerified);
                // Google returns with a plain link, so this cookie needs no access from other sites. Without the
                // need for https, Safari also accepts it on http://localhost.
                google.CorrelationCookie.SameSite = SameSiteMode.Lax;
                google.CorrelationCookie.SecurePolicy = CookieSecurePolicy.SameAsRequest;
                SetUp(google, "google");
            });
        }
        if (IsSet("Apple:ClientId", "Apple:TeamId", "Apple:KeyId", "Apple:PrivateKey"))
        {
            authentication.AddApple(apple =>
            {
                apple.ClientId = config["Apple:ClientId"]!;
                apple.TeamId = config["Apple:TeamId"]!;
                apple.KeyId = config["Apple:KeyId"]!;
                apple.GenerateClientSecret = true;
                // An .env file holds the key in one line, with \n in place of the line breaks.
                var key = config["Apple:PrivateKey"]!.Replace("\\n", "\n");
                apple.PrivateKey = (_, _) => Task.FromResult(key.AsMemory());
                apple.Events.OnCreatingTicket = AddAppleName;
                SetUp(apple, "apple");
            });
        }

        bool IsSet(params string[] keys) => keys.All(key => !string.IsNullOrWhiteSpace(config[key]));
    }

    private static void SetUp(OAuthOptions options, string provider)
    {
        options.SignInScheme = IdentityConstants.ExternalScheme;
        options.CallbackPath = $"{Root}/{provider}/callback";
        // The storefront changes the page itself, so that it can show a problem in place.
        options.Events.OnRedirectToAuthorizationEndpoint = context =>
            context.Response.WriteAsJsonAsync(new ExternalPage(context.RedirectUri));
        options.Events.OnAccessDenied = context =>
        {
            context.Response.Redirect(BackToSignIn(provider, "cancelled"));
            context.HandleResponse();
            return Task.CompletedTask;
        };
        options.Events.OnRemoteFailure = context =>
        {
            context.HttpContext.RequestServices.GetRequiredService<ILoggerFactory>()
                .CreateLogger(typeof(ExternalSignIn))
                .LogWarning(context.Failure, "Signing in with {Provider} failed.", provider);
            context.Response.Redirect(BackToSignIn(provider, "failed"));
            context.HandleResponse();
            return Task.CompletedTask;
        };
    }

    /// <summary>Apple sends the name once, on the very first visit, and beside the signed answer.</summary>
    private static async Task AddAppleName(OAuthCreatingTicketContext context)
    {
        if (!context.Request.HasFormContentType) return;
        var form = await context.Request.ReadFormAsync(context.HttpContext.RequestAborted);
        if (form["user"].ToString() is not { Length: > 0 } user) return;
        try
        {
            var name = JsonDocument.Parse(user).RootElement.GetProperty("name");
            context.Identity!.AddClaim(new Claim(ClaimTypes.GivenName, name.GetProperty("firstName").GetString() ?? ""));
            context.Identity!.AddClaim(new Claim(ClaimTypes.Surname, name.GetProperty("lastName").GetString() ?? ""));
        }
        catch (Exception exception) when (exception is JsonException or KeyNotFoundException or InvalidOperationException)
        {
            // Without a name the account still works. The first order asks for it.
        }
    }

    /// <summary>
    /// Google and Apple return visitors to the address of the storefront, not of this API. The storefront passes
    /// on which address the visitor is on.
    /// </summary>
    public static void UseSiteAddress(this WebApplication app)
    {
        var site = app.Services.GetRequiredService<IOptions<SiteOptions>>().Value;
        app.UseWhen(http => site.Urls.Length > 0 && http.Request.Path.StartsWithSegments(Root), branch =>
            branch.Use((http, next) =>
            {
                var request = http.Request;
                var address = new Uri(site.Known($"{request.Scheme}://{request.Headers["X-Forwarded-Host"]}"));
                request.Scheme = address.Scheme;
                // Authority leaves out the usual port. Google and Apple compare the address letter by letter.
                request.Host = new HostString(address.Authority);
                return next(http);
            }));
    }

    public static void MapExternalSignIn(this RouteGroupBuilder account)
    {
        account.MapPost("/external/{provider}", Start).WithName("startExternalSignIn")
            .Produces<ExternalPage>().ProducesProblem(StatusCodes.Status409Conflict);
        // Only for the browser on its way back, so not part of the description that the storefront is built from.
        account.MapGet("/external/finish", Finish).ExcludeFromDescription();
    }

    private static async Task<Results<ChallengeHttpResult, NotFound, ProblemHttpResult>> Start(
        string provider, SignInManager<Customer> signIn, IAuthenticationSchemeProvider schemes)
    {
        if (!Schemes.TryGetValue(provider, out var scheme)) return TypedResults.NotFound();
        if (await schemes.GetSchemeAsync(scheme) is null)
        {
            return Problems.Create("not_set_up", $"Signing in with {scheme} is not set up yet. Use your email for now.");
        }
        var properties = signIn.ConfigureExternalAuthenticationProperties(scheme, $"{Root}/finish");
        // On a shared computer, Google would otherwise take whoever signed in last without asking.
        if (provider == "google") properties.SetParameter(GoogleChallengeProperties.PromptParameterKey, "select_account");
        return TypedResults.Challenge(properties, [scheme]);
    }

    private static async Task<RedirectHttpResult> Finish(
        HttpContext http, ShopDb db, UserManager<Customer> customers, SignInManager<Customer> signIn,
        CancellationToken cancel)
    {
        // Empty when someone opens this address by hand, or comes back to it much later.
        if (await signIn.GetExternalLoginInfoAsync() is not { } login) return TypedResults.LocalRedirect("/sign-in");
        var provider = Schemes.Single(scheme => scheme.Value == login.LoginProvider).Key;

        var customer = await customers.FindByLoginAsync(login.LoginProvider, login.ProviderKey);
        if (customer is null)
        {
            if (VerifiedEmail(login) is not { } email) return await Leave("no_email");
            customer = await customers.FindByEmailAsync(email);
            // The cookie stays, for ConnectPending.
            if (customer is { EmailConfirmed: false }) return TypedResults.LocalRedirect(BackToSignIn(provider, "connect"));
            try
            {
                customer = await Connect(db, customers, customer, login, email, cancel);
            }
            catch (DbUpdateException exception) when (exception.IsDuplicate())
            {
                // Two tabs at the same moment. The other one made the account, so the next try gets in.
                return await Leave("failed");
            }
        }

        await signIn.SignInAsync(customer, isPersistent: true);
        await http.SignOutAsync(IdentityConstants.ExternalScheme);
        return TypedResults.LocalRedirect($"/account?signed-in={provider}");

        async Task<RedirectHttpResult> Leave(string result)
        {
            await http.SignOutAsync(IdentityConstants.ExternalScheme);
            return TypedResults.LocalRedirect(BackToSignIn(provider, result));
        }
    }

    /// <summary>
    /// Creates the account if there is none. An existing one gets here only if Google or Apple confirmed its
    /// address before, so it belongs to the same person.
    /// </summary>
    private static async Task<Customer> Connect(
        ShopDb db, UserManager<Customer> customers, Customer? customer, ExternalLoginInfo login, string email,
        CancellationToken cancel)
    {
        // Both or nothing. Nobody could ever get into an account that has neither a password nor a login.
        await using var transaction = await db.Database.BeginTransactionAsync(cancel);
        if (customer is null)
        {
            customer = new Customer
            {
                FirstName = Name(ClaimTypes.GivenName),
                LastName = Name(ClaimTypes.Surname),
                Email = email,
                UserName = email,
                EmailConfirmed = true,
            };
            Check(await customers.CreateAsync(customer));
        }
        Check(await customers.AddLoginAsync(customer, login));
        await transaction.CommitAsync(cancel);
        return customer;

        string Name(string claim)
        {
            var name = login.Principal.FindFirstValue(claim)?.Trim() ?? "";
            return name.Length > 100 ? name[..100] : name;
        }

        static void Check(IdentityResult result)
        {
            if (!result.Succeeded)
            {
                throw new InvalidOperationException(string.Join(' ', result.Errors.Select(error => error.Description)));
            }
        }
    }

    /// <summary>
    /// After a sign-in with a password: if the visitor just came from Google or Apple with the same email address,
    /// that login opens this account from now on.
    /// </summary>
    public static async Task ConnectPending(
        Customer customer, UserManager<Customer> customers, SignInManager<Customer> signIn)
    {
        if (await signIn.GetExternalLoginInfoAsync() is not { } login) return;
        await signIn.Context.SignOutAsync(IdentityConstants.ExternalScheme);
        if (VerifiedEmail(login) is not { } email || customers.NormalizeEmail(email) != customer.NormalizedEmail) return;
        customer.EmailConfirmed = true;
        await customers.AddLoginAsync(customer, login);
    }

    private static string? VerifiedEmail(ExternalLoginInfo login) =>
        bool.TryParse(login.Principal.FindFirstValue(EmailVerified), out var verified) && verified
            ? login.Principal.FindFirstValue(ClaimTypes.Email)?.Trim().ToLowerInvariant()
            : null;

    private static string BackToSignIn(string provider, string result) => $"/sign-in?provider={provider}&result={result}";
}
