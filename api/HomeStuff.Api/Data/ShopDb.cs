using Microsoft.AspNetCore.DataProtection.EntityFrameworkCore;
using Microsoft.AspNetCore.Identity.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore;

namespace HomeStuff.Api.Data;

public class ShopDb(DbContextOptions<ShopDb> options)
    : IdentityUserContext<Customer, Guid>(options), IDataProtectionKeyContext
{
    public DbSet<Category> Categories => Set<Category>();
    public DbSet<Product> Products => Set<Product>();
    public DbSet<SavedCartItem> SavedCartItems => Set<SavedCartItem>();
    public DbSet<SavedWish> SavedWishes => Set<SavedWish>();
    public DbSet<Order> Orders => Set<Order>();
    public DbSet<CardPayment> CardPayments => Set<CardPayment>();
    public DbSet<PromoCode> PromoCodes => Set<PromoCode>();
    public DbSet<Subscriber> Subscribers => Set<Subscriber>();
    public DbSet<ContactMessage> ContactMessages => Set<ContactMessage>();

    /// <summary>Keys that protect the sign-in cookie. Kept here so a restart signs nobody out.</summary>
    public DbSet<DataProtectionKey> DataProtectionKeys => Set<DataProtectionKey>();

    protected override void ConfigureConventions(ModelConfigurationBuilder conventions)
    {
        conventions.Properties<decimal>().HavePrecision(10, 2);
        conventions.Properties<ShippingMethod>().HaveConversion<string>().HaveMaxLength(20);
        conventions.Properties<PaymentMethod>().HaveConversion<string>().HaveMaxLength(20);
        conventions.Properties<OrderStatus>().HaveConversion<string>().HaveMaxLength(20);
        conventions.Properties<CardPaymentState>().HaveConversion<string>().HaveMaxLength(20);
    }

    protected override void OnModelCreating(ModelBuilder model)
    {
        base.OnModelCreating(model);

        model.Entity<Product>(product =>
        {
            product.HasIndex(p => p.Slug).IsUnique();
            product.HasIndex(p => p.Position);
            product.Property(p => p.Rating).HasPrecision(2, 1);
            product.ComplexCollection(p => p.Specs, specs => specs.ToJson());
            product.ToTable(table =>
            {
                table.HasCheckConstraint("CK_Products_Stock", "\"Stock\" >= 0");
                table.HasCheckConstraint("CK_Products_Price", "\"Price\" > 0");
            });
        });

        model.Entity<Customer>(customer =>
        {
            customer.ToTable("Customers");
            customer.ComplexProperty(c => c.Address);
        });

        model.Entity<SavedCartItem>(item =>
        {
            item.HasKey(i => new { i.CustomerId, i.ProductId, i.Option });
            item.ToTable(table => table.HasCheckConstraint("CK_SavedCartItems_Qty", "\"Qty\" > 0"));
            item.HasOne<Customer>().WithMany().HasForeignKey(i => i.CustomerId);
        });

        model.Entity<SavedWish>(wish =>
        {
            wish.HasKey(w => new { w.CustomerId, w.ProductId });
            wish.HasOne<Customer>().WithMany().HasForeignKey(w => w.CustomerId);
        });

        model.HasSequence<int>("OrderNumbers").StartsAt(300001);
        model.Entity<Order>(order =>
        {
            order.HasIndex(o => o.RequestId).IsUnique();
            order.HasIndex(o => o.Number).IsUnique();
            order.HasIndex(o => o.Email);
            order.HasIndex(o => new { o.CustomerId, o.CreatedAt });
            order.Property(o => o.Number).HasDefaultValueSql("'HS-' || nextval('\"OrderNumbers\"')");
            order.ComplexProperty(o => o.Address);
            // Orders outlive the account that placed them.
            order.HasOne<Customer>().WithMany().HasForeignKey(o => o.CustomerId).OnDelete(DeleteBehavior.SetNull);
        });
        model.Entity<CardPayment>(payment =>
        {
            payment.HasKey(p => p.OrderId);
            payment.HasIndex(p => p.Token).IsUnique();
            payment.HasIndex(p => p.State);
            payment.HasOne(p => p.Order).WithOne(o => o.CardPayment).HasForeignKey<CardPayment>(p => p.OrderId);
        });
        model.Entity<OrderItem>(item =>
        {
            item.ToTable("OrderItems", table => table.HasCheckConstraint("CK_OrderItems_Qty", "\"Qty\" > 0"));
            item.HasOne(i => i.Product).WithMany().OnDelete(DeleteBehavior.Restrict);
        });

        model.Entity<PromoCode>().HasKey(p => p.Code);
        model.Entity<Subscriber>().HasKey(s => s.Email);
    }
}
