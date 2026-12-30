namespace HomeStuff.Api;

public static class RateLimits
{
    /// <summary>For requests that change data or check a secret. Counted per visitor address.</summary>
    public const string Forms = "forms";
}
