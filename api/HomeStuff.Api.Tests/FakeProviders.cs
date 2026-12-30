using System.Collections.Concurrent;
using System.Net;
using System.Net.Http.Json;
using System.Security.Cryptography;
using System.Text.Json;
using Microsoft.AspNetCore.WebUtilities;
using Microsoft.IdentityModel.JsonWebTokens;
using Microsoft.IdentityModel.Tokens;

namespace HomeStuff.Api.Tests;

/// <summary>
/// Answers like Google and Apple. It refuses calls that they would refuse too: a wrong secret, a code used twice,
/// or a return address other than the one the visitor left from.
/// </summary>
public class FakeProviders : HttpMessageHandler
{
    public const string GoogleId = "test.apps.googleusercontent.com";
    public const string GoogleSecret = "google-test-secret";
    public const string AppleId = "example.homestuff.web";
    public const string AppleTeam = "TESTTEAM01";
    public const string AppleKeyId = "TESTKEY001";

    private static readonly ECDsa ShopKey = ECDsa.Create(ECCurve.NamedCurves.nistP256);
    private static readonly RsaSecurityKey AppleKey = new(RSA.Create(2048)) { KeyId = "apple-1" };

    /// <summary>Has the name of Apple's key, but is a different one.</summary>
    private static readonly RsaSecurityKey ForgedKey = new(RSA.Create(2048)) { KeyId = "apple-1" };

    /// <summary>As it looks in an .env file: one line, with \n in place of the line breaks.</summary>
    public static string ApplePrivateKey { get; } = ShopKey.ExportPkcs8PrivateKeyPem().Replace("\n", "\\n");

    public record Person(
        string Id, string? Email = null, bool Verified = true, string? FirstName = null, string? LastName = null)
    {
        public bool Forged { get; init; }
    }

    private record Code(Person Person, string ReturnTo);

    private readonly ConcurrentDictionary<string, Code> codes = new();
    private readonly ConcurrentDictionary<string, Person> tokens = new();

    /// <summary>What happens when someone agrees on the page of Google or Apple.</summary>
    public string Agree(Person person, string returnTo)
    {
        var code = Guid.NewGuid().ToString("N");
        codes[code] = new Code(person, returnTo);
        return code;
    }

    protected override async Task<HttpResponseMessage> SendAsync(HttpRequestMessage message, CancellationToken cancel) =>
        message.RequestUri!.AbsoluteUri switch
        {
            "https://oauth2.googleapis.com/token" => GoogleToken(await Form(message, cancel)),
            "https://www.googleapis.com/oauth2/v3/userinfo" => GooglePerson(message.Headers.Authorization!.Parameter!),
            "https://appleid.apple.com/auth/token" => await AppleToken(await Form(message, cancel)),
            "https://appleid.apple.com/.well-known/openid-configuration" => Answer(new
            {
                issuer = "https://appleid.apple.com",
                jwks_uri = "https://appleid.apple.com/auth/keys",
            }),
            "https://appleid.apple.com/auth/keys" => AppleKeys(),
            _ => new HttpResponseMessage(HttpStatusCode.NotFound),
        };

    private HttpResponseMessage GoogleToken(Dictionary<string, string> form)
    {
        if (form["client_id"] != GoogleId || form["client_secret"] != GoogleSecret) return Refuse("invalid_client");
        if (form["code_verifier"].Length < 43 || Redeem(form) is not { } person) return Refuse("invalid_grant");
        var token = Guid.NewGuid().ToString("N");
        tokens[token] = person;
        return Answer(new { access_token = token, token_type = "Bearer", expires_in = 3599 });
    }

    private HttpResponseMessage GooglePerson(string token)
    {
        var person = tokens[token];
        return Answer(new Dictionary<string, object?>
        {
            ["sub"] = person.Id,
            ["given_name"] = person.FirstName,
            ["family_name"] = person.LastName,
            ["email"] = person.Email,
            ["email_verified"] = person.Verified,
        }.Where(pair => pair.Value is not null).ToDictionary());
    }

    private async Task<HttpResponseMessage> AppleToken(Dictionary<string, string> form)
    {
        var secret = await new JsonWebTokenHandler().ValidateTokenAsync(form["client_secret"], new TokenValidationParameters
        {
            ValidIssuer = AppleTeam,
            ValidAudience = "https://appleid.apple.com",
            IssuerSigningKey = new ECDsaSecurityKey(ShopKey) { KeyId = AppleKeyId },
        });
        if (form["client_id"] != AppleId || !secret.IsValid || !Equals(secret.Claims["sub"], AppleId))
        {
            return Refuse("invalid_client");
        }
        if (Redeem(form) is not { } person) return Refuse("invalid_grant");

        var claims = new Dictionary<string, object> { ["sub"] = person.Id };
        if (person.Email is not null)
        {
            claims["email"] = person.Email;
            claims["email_verified"] = person.Verified;
        }
        var idToken = new JsonWebTokenHandler().CreateToken(new SecurityTokenDescriptor
        {
            Issuer = "https://appleid.apple.com",
            Audience = AppleId,
            Expires = DateTime.UtcNow.AddMinutes(10),
            Claims = claims,
            SigningCredentials = new SigningCredentials(person.Forged ? ForgedKey : AppleKey, SecurityAlgorithms.RsaSha256),
        });
        return Answer(new { access_token = "unused", token_type = "Bearer", expires_in = 3600, id_token = idToken });
    }

    private static HttpResponseMessage AppleKeys()
    {
        var key = AppleKey.Rsa.ExportParameters(false);
        return Answer(new
        {
            keys = new[]
            {
                new
                {
                    kty = "RSA", kid = AppleKey.KeyId, use = "sig", alg = "RS256",
                    n = Base64UrlEncoder.Encode(key.Modulus), e = Base64UrlEncoder.Encode(key.Exponent),
                },
            },
        });
    }

    private Person? Redeem(Dictionary<string, string> form) =>
        codes.TryRemove(form["code"], out var code) && form["redirect_uri"] == code.ReturnTo ? code.Person : null;

    private static async Task<Dictionary<string, string>> Form(HttpRequestMessage message, CancellationToken cancel) =>
        QueryHelpers.ParseQuery(await message.Content!.ReadAsStringAsync(cancel))
            .ToDictionary(pair => pair.Key, pair => pair.Value.ToString());

    private static HttpResponseMessage Answer(object body) =>
        new(HttpStatusCode.OK) { Content = JsonContent.Create(body, options: new JsonSerializerOptions()) };

    private static HttpResponseMessage Refuse(string error) =>
        new(HttpStatusCode.BadRequest) { Content = JsonContent.Create(new { error }) };
}
