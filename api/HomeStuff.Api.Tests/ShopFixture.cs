using System.Net.Http.Json;
using System.Text.Json;
using System.Text.Json.Serialization;
using AspNet.Security.OAuth.Apple;
using HomeStuff.Api.Checkout;
using HomeStuff.Api.Data;
using Microsoft.AspNetCore.Authentication.Google;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.AspNetCore.TestHost;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Npgsql;
using Testcontainers.PostgreSql;

namespace HomeStuff.Api.Tests;

/// <summary>
/// Runs the real API on a real PostgreSQL. By default Docker starts a fresh one.
/// Set TEST_DATABASE to a connection string to use a server that is already running.
/// Each run gets its own database there and removes it at the end.
/// </summary>
public class ShopFixture : WebApplicationFactory<Program>, IAsyncLifetime
{
    public static readonly JsonSerializerOptions Json = new(JsonSerializerDefaults.Web)
    {
        Converters = { new JsonStringEnumConverter(JsonNamingPolicy.CamelCase) },
    };

    private PostgreSqlContainer? container;
    private string connection = "";

    protected virtual int FormsPerMinute => 100_000;
    protected virtual bool WithIyzico => true;
    protected virtual bool WithProviders => true;

    public FakeIyzico Iyzico { get; } = new();
    public FakeProviders Providers { get; } = new();

    public async Task InitializeAsync()
    {
        var server = Environment.GetEnvironmentVariable("TEST_DATABASE");
        if (string.IsNullOrEmpty(server))
        {
            container = new PostgreSqlBuilder("postgres:18-alpine").Build();
            await container.StartAsync();
            server = container.GetConnectionString();
        }
        connection = new NpgsqlConnectionStringBuilder(server)
        {
            Database = $"homestuff_test_{Guid.NewGuid():N}",
        }.ConnectionString;
    }

    protected override void ConfigureWebHost(IWebHostBuilder builder) => builder
        .UseSetting("ConnectionStrings:Shop", connection)
        .UseSetting("FormsPerMinute", FormsPerMinute.ToString())
        // Set in any case, so that keys on this computer never reach a test.
        .UseSetting("Iyzico:ApiKey", WithIyzico ? FakeIyzico.ApiKey : "")
        .UseSetting("Iyzico:SecretKey", WithIyzico ? FakeIyzico.SecretKey : "")
        .UseSetting("Iyzico:BaseUrl", "https://iyzico.example")
        .UseSetting("Site:Urls:0", "https://shop.example")
        .UseSetting("Site:Urls:1", "https://second.example")
        .UseSetting("Google:ClientId", WithProviders ? FakeProviders.GoogleId : "")
        .UseSetting("Google:ClientSecret", WithProviders ? FakeProviders.GoogleSecret : "")
        .UseSetting("Apple:ClientId", WithProviders ? FakeProviders.AppleId : "")
        .UseSetting("Apple:TeamId", WithProviders ? FakeProviders.AppleTeam : "")
        .UseSetting("Apple:KeyId", WithProviders ? FakeProviders.AppleKeyId : "")
        .UseSetting("Apple:PrivateKey", WithProviders ? FakeProviders.ApplePrivateKey : "")
        .ConfigureTestServices(services =>
        {
            services.AddHttpClient<Iyzico>().ConfigurePrimaryHttpMessageHandler(() => Iyzico);
            services.Configure<GoogleOptions>(GoogleDefaults.AuthenticationScheme,
                google => google.BackchannelHttpHandler = Providers);
            services.Configure<AppleAuthenticationOptions>(AppleAuthenticationDefaults.AuthenticationScheme,
                apple => apple.BackchannelHttpHandler = Providers);
        });

    async Task IAsyncLifetime.DisposeAsync()
    {
        await WithDb(db => db.Database.EnsureDeletedAsync());
        await DisposeAsync();
        if (container is not null) await container.DisposeAsync();
    }

    /// <summary>A browser with its own cookies. The address matches the secure flag of the cookie.</summary>
    /// <param name="follow">Whether it follows redirects on its own.</param>
    public HttpClient Browser(bool follow = true) => CreateClient(new WebApplicationFactoryClientOptions
    {
        BaseAddress = new Uri("https://localhost"),
        AllowAutoRedirect = follow,
    });

    public async Task<T> WithDb<T>(Func<ShopDb, Task<T>> run)
    {
        await using var scope = Services.CreateAsyncScope();
        return await run(scope.ServiceProvider.GetRequiredService<ShopDb>());
    }

    /// <summary>Adds a product that only the calling test uses, so tests can run side by side.</summary>
    public async Task<string> AddProduct(decimal price, int stock, params string[] options)
    {
        var slug = $"test-{Guid.NewGuid():N}";
        await WithDb(db =>
        {
            db.Add(new Product
            {
                Slug = slug,
                Name = $"Product {slug}",
                CategoryId = "electronics",
                Price = price,
                Rating = 4.5m,
                Photo = "photo-1",
                OptionLabel = options.Length > 0 ? "Color" : null,
                OptionValues = options,
                Blurb = "For a test.",
                Stock = stock,
                Position = 1000,
            });
            return db.SaveChangesAsync();
        });
        return slug;
    }

    public Task<int> StockOf(string slug) =>
        WithDb(db => db.Products.Where(p => p.Slug == slug).Select(p => p.Stock).SingleAsync());
}

public static class Http
{
    public static async Task<T> Read<T>(this HttpResponseMessage response)
    {
        var text = await response.Content.ReadAsStringAsync();
        Assert.True(response.IsSuccessStatusCode, $"{(int)response.StatusCode}: {text}");
        return JsonSerializer.Deserialize<T>(text, ShopFixture.Json)!;
    }

    public static async Task EnsureOk(this HttpResponseMessage response) => Assert.True(
        response.IsSuccessStatusCode, $"{(int)response.StatusCode}: {await response.Content.ReadAsStringAsync()}");

    public static async Task<string?> ProblemCode(this HttpResponseMessage response)
    {
        var problem = await response.Content.ReadFromJsonAsync<JsonElement>();
        return problem.TryGetProperty("code", out var code) ? code.GetString() : null;
    }

    public static Task<HttpResponseMessage> Post(this HttpClient http, string path, object body) =>
        http.PostAsJsonAsync(path, body, ShopFixture.Json);

    public static Task<HttpResponseMessage> Put(this HttpClient http, string path, object body) =>
        http.PutAsJsonAsync(path, body, ShopFixture.Json);
}
