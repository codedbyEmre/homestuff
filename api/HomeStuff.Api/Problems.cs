using Microsoft.AspNetCore.Http.HttpResults;
using Microsoft.EntityFrameworkCore;
using Npgsql;

namespace HomeStuff.Api;

public static class Problems
{
    /// <summary>A refusal the storefront can act on: a stable code, and a text it can show as it is.</summary>
    public static ProblemHttpResult Create(string code, string detail, int status = StatusCodes.Status409Conflict) =>
        TypedResults.Problem(detail, statusCode: status, extensions: [new("code", code)]);

    public static bool IsDuplicate(this DbUpdateException exception) =>
        exception.InnerException is PostgresException { SqlState: PostgresErrorCodes.UniqueViolation };
}
