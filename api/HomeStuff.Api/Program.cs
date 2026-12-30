using System.Text.Json;
using System.Text.Json.Serialization;
using System.Threading.RateLimiting;
using HomeStuff.Api;
using HomeStuff.Api.Account;
using HomeStuff.Api.Catalog;
using HomeStuff.Api.Checkout;
using HomeStuff.Api.Contact;
using HomeStuff.Api.Data;
using Microsoft.AspNetCore.DataProtection;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;

var builder = WebApplication.CreateBuilder(args);
var services = builder.Services;

// The largest honest request is a full cart, far below this.
builder.WebHost.ConfigureKestrel(server => server.Limits.MaxRequestBodySize = 256 * 1024);

services.AddDbContext<ShopDb>((provider, options) => options
    .UseNpgsql(provider.GetRequiredService<IConfiguration>().GetConnectionString("Shop"))
    .UseAsyncSeeding((db, _, cancel) => Seed.RunAsync(db, cancel)));
services.AddOptions<SiteOptions>().BindConfiguration("Site")
    .Validate(site => site.Urls.Length > 0, "Set Site:Urls to the address that customers shop at.")
    .ValidateOnStart();
services.AddOptions<IyzicoOptions>().BindConfiguration("Iyzico");
services.AddHttpClient<Iyzico>(http => http.Timeout = TimeSpan.FromSeconds(20));
services.AddSingleton(TimeProvider.System);
services.AddScoped<CardPayments>();
if (builder.Configuration.GetSection("Iyzico").Get<IyzicoOptions>() is { Enabled: true })
{
    services.AddHostedService<PaymentSweeper>();
}

services.AddHealthChecks().AddDbContextCheck<ShopDb>();

services.AddDataProtection().SetApplicationName("HomeStuff").PersistKeysToDbContext<ShopDb>();
services
    .AddIdentityCore<Customer>(options =>
    {
        options.User.RequireUniqueEmail = true;
        // User names are email addresses, so the default list of characters is too short.
        options.User.AllowedUserNameCharacters = "";
        // Length matters more than a mix of character types.
        options.Password = new PasswordOptions
        {
            RequiredLength = Passwords.MinLength,
            RequireDigit = false,
            RequireLowercase = false,
            RequireUppercase = false,
            RequireNonAlphanumeric = false,
        };
    })
    .AddEntityFrameworkStores<ShopDb>()
    .AddSignInManager();
var authentication = services.AddAuthentication(IdentityConstants.ApplicationScheme);
authentication.AddIdentityCookies(cookies =>
    cookies.ApplicationCookie!.Configure(options =>
    {
        options.Cookie.Name = "homestuff";
        options.Cookie.HttpOnly = true;
        // Never sent along with requests that start on another site.
        options.Cookie.SameSite = SameSiteMode.Strict;
        options.ExpireTimeSpan = TimeSpan.FromDays(30);
        options.Events.OnRedirectToLogin = context => Refuse(context.Response, StatusCodes.Status401Unauthorized);
        options.Events.OnRedirectToAccessDenied = context => Refuse(context.Response, StatusCodes.Status403Forbidden);

        static Task Refuse(HttpResponse response, int status)
        {
            response.StatusCode = status;
            return Task.CompletedTask;
        }
    }));
authentication.AddExternalSignIn(builder.Configuration);
services.AddAuthorization();

services.AddRateLimiter(limits =>
{
    limits.RejectionStatusCode = StatusCodes.Status429TooManyRequests;
    limits.AddPolicy(RateLimits.Forms, http => RateLimitPartition.GetFixedWindowLimiter(
        http.Connection.RemoteIpAddress,
        _ => new FixedWindowRateLimiterOptions
        {
            PermitLimit = http.RequestServices.GetRequiredService<IConfiguration>().GetValue("FormsPerMinute", 30),
            Window = TimeSpan.FromMinutes(1),
        }));
});

services.ConfigureHttpJsonOptions(options =>
{
    var json = options.SerializerOptions;
    json.NumberHandling = JsonNumberHandling.Strict;
    json.RespectNullableAnnotations = true;
    json.Converters.Add(new JsonStringEnumConverter(JsonNamingPolicy.CamelCase, allowIntegerValues: false));
});
// Unreadable requests get the same 400 answer in development as in production.
services.Configure<RouteHandlerOptions>(options => options.ThrowOnBadRequest = false);
services.AddValidation();
services.AddProblemDetails();
services.AddOpenApi();

var app = builder.Build();

app.UseExceptionHandler();
app.UseStatusCodePages();
app.UseSiteAddress();
app.UseAuthentication();
app.UseAuthorization();
app.UseRateLimiter();

if (app.Environment.IsDevelopment()) app.MapOpenApi();
app.MapHealthChecks("/health");

var api = app.MapGroup("/api");
api.MapCatalog();
api.MapAccount();
api.MapOrders();
api.MapPayments();
api.MapContact();

// EF Core takes a database lock here, so several copies of the API can start at once.
await using (var scope = app.Services.CreateAsyncScope())
{
    await scope.ServiceProvider.GetRequiredService<ShopDb>().Database.MigrateAsync();
}

await app.RunAsync();
