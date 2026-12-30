using System.Collections;
using System.ComponentModel.DataAnnotations;

namespace HomeStuff.Api;

/// <summary>JSON can hold null inside a list even where the C# type says it cannot.</summary>
public sealed class NoNullsAttribute() : ValidationAttribute("The field {0} must not contain null.")
{
    public override bool IsValid(object? value) =>
        value is not IEnumerable list || list.Cast<object?>().All(item => item is not null);
}
