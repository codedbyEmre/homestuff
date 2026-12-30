using Microsoft.AspNetCore.Identity;

namespace HomeStuff.Api.Data;

public class Category
{
    public required string Id { get; init; }
    public required string Name { get; set; }
    public int Position { get; set; }
}

public class Product
{
    public int Id { get; init; }
    public required string Slug { get; init; }
    public required string Name { get; set; }
    public required string CategoryId { get; set; }
    public Category? Category { get; init; }
    public decimal Price { get; set; }
    /// <summary>Previous price. Set only while the product is on sale.</summary>
    public decimal? CompareAt { get; set; }
    public decimal Rating { get; set; }
    public int Reviews { get; set; }
    public string? Badge { get; set; }
    public bool IsNew { get; set; }
    public bool BestSeller { get; set; }
    /// <summary>Unsplash photo id, such as photo-1616137422495-1e9e46e2aa77.</summary>
    public required string Photo { get; set; }
    /// <summary>Focal point as x and y, from 0 to 1. Used for crops.</summary>
    public double[]? Focus { get; set; }
    public double? Zoom { get; set; }
    public string[] MorePhotos { get; set; } = [];
    public string? OptionLabel { get; set; }
    public string[] OptionValues { get; set; } = [];
    public required string Blurb { get; set; }
    public string[] Features { get; set; } = [];
    public List<Spec> Specs { get; set; } = [];
    public int Stock { get; set; }
    /// <summary>Place in the default order of the shop.</summary>
    public int Position { get; set; }
}

public class Spec
{
    public required string Label { get; set; }
    public required string Value { get; set; }
}

public class Address
{
    public required string Street { get; set; }
    public required string City { get; set; }
    public required string Postcode { get; set; }
    public required string Country { get; set; }
}

public class Customer : IdentityUser<Guid>
{
    public required string FirstName { get; set; }
    public required string LastName { get; set; }
    public Address? Address { get; set; }
    public DateTimeOffset CreatedAt { get; init; } = DateTimeOffset.UtcNow;
}

/// <summary>One line of a signed-in customer's cart. Guests keep theirs in the browser.</summary>
public class SavedCartItem
{
    public Guid CustomerId { get; init; }
    public int ProductId { get; init; }
    public Product? Product { get; init; }
    /// <summary>Empty when the product has no options, because it is part of the key.</summary>
    public required string Option { get; init; }
    public int Qty { get; init; }
    public int Position { get; init; }
}

public class SavedWish
{
    public Guid CustomerId { get; init; }
    public int ProductId { get; init; }
    public Product? Product { get; init; }
    public int Position { get; init; }
}

public enum ShippingMethod { Standard, Express }

public enum PaymentMethod { Delivery, Card }

/// <summary>
/// AwaitingPayment holds the stock while the customer is on iyzico's page. PaymentReview means that iyzico took
/// the money but is still checking for fraud, so nothing may be sent yet.
/// </summary>
public enum OrderStatus { BeingPacked, OnItsWay, Delivered, Cancelled, AwaitingPayment, PaymentReview }

public class Order
{
    public Guid Id { get; init; } = Guid.CreateVersion7();
    /// <summary>Chosen by the browser, so that a repeated request never creates a second order.</summary>
    public Guid RequestId { get; init; }
    /// <summary>The number customers see. The database fills it in.</summary>
    public string Number { get; init; } = null!;
    public Guid? CustomerId { get; init; }
    public required string Email { get; init; }
    public required string FirstName { get; init; }
    public required string LastName { get; init; }
    public required Address Address { get; init; }
    public ShippingMethod Shipping { get; init; }
    public PaymentMethod Payment { get; init; }
    public CardPayment? CardPayment { get; init; }
    public OrderStatus Status { get; set; }
    public string? PromoCode { get; init; }
    public decimal Subtotal { get; init; }
    public decimal Discount { get; init; }
    public decimal ShippingCost { get; init; }
    public decimal Total { get; init; }
    public DateTimeOffset CreatedAt { get; init; } = DateTimeOffset.UtcNow;
    /// <summary>Empty until a card payment arrives. Customers only see orders that have it.</summary>
    public DateTimeOffset? ConfirmedAt { get; set; }
    public List<OrderItem> Items { get; init; } = [];
}

/// <summary>Open: may still be paid. Returning: paid too late, and on its way back to the customer.</summary>
public enum CardPaymentState { Open, Paid, Unpaid, Returning, Returned, ReturnRefused }

/// <summary>The one iyzico page an order can be paid on. No card details, because the shop never gets them.</summary>
public class CardPayment
{
    public Guid OrderId { get; init; }
    public Order? Order { get; init; }
    public CardPaymentState State { get; set; }
    /// <summary>iyzico's name for the payment page. Empty until the page is open.</summary>
    public string? Token { get; init; }
    public string? PageUrl { get; init; }
    /// <summary>iyzico's name for the payment itself, as its panel shows it.</summary>
    public string? PaymentId { get; set; }
    public DateTimeOffset CreatedAt { get; init; } = DateTimeOffset.UtcNow;
}

/// <summary>Name and price are copied, so later catalogue changes never alter an old order.</summary>
public class OrderItem
{
    public int Id { get; init; }
    public int ProductId { get; init; }
    public Product? Product { get; init; }
    public required string Name { get; init; }
    public string? Option { get; init; }
    public decimal UnitPrice { get; init; }
    public int Qty { get; init; }
}

public class PromoCode
{
    public required string Code { get; init; }
    public int Percent { get; set; }
    public bool FirstOrderOnly { get; set; }
    public bool Active { get; set; }
}

public class Subscriber
{
    public required string Email { get; init; }
    public DateTimeOffset CreatedAt { get; init; } = DateTimeOffset.UtcNow;
}

public class ContactMessage
{
    public int Id { get; init; }
    public required string Name { get; init; }
    public required string Email { get; init; }
    public required string Topic { get; init; }
    public required string Body { get; init; }
    public DateTimeOffset CreatedAt { get; init; } = DateTimeOffset.UtcNow;
}
