namespace HomeStuff.Api;

public class SiteOptions
{
    /// <summary>
    /// Addresses customers shop at, such as https://example.com. iyzico, Google and Apple send them back there.
    /// </summary>
    public string[] Urls { get; set; } = [];

    /// <summary>Only known addresses, because the visitor's browser says which one it is on.</summary>
    public string Known(string? origin) => Urls.Contains(origin) ? origin! : Urls[0];
}
