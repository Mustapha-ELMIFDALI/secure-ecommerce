package ma.enset.securecommerce.product;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import ma.enset.securecommerce.common.ConflictException;

import java.math.BigDecimal;
import java.time.Instant;

@Entity
@Table(name = "products")
public class Product {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    private String name;
    private String description;
    @Enumerated(EnumType.STRING)
    private ProductCategory category;
    private BigDecimal price;
    private int stock;
    private String imageUrl;
    @Column(updatable = false)
    private Instant createdAt = Instant.now();

    protected Product() {
    }

    public Product(ProductDtos.ProductRequest request) {
        apply(request);
    }

    public final void apply(ProductDtos.ProductRequest request) {
        this.name = request.name().strip();
        this.description = request.description().strip();
        this.category = request.category();
        this.price = request.price();
        this.stock = request.stock();
        this.imageUrl = request.imageUrl();
    }

    public void removeFromStock(int quantity) {
        if (quantity > stock) {
            throw new ConflictException("Stock insuffisant pour « " + name + " ».");
        }
        stock -= quantity;
    }

    public Long getId() { return id; }
    public String getName() { return name; }
    public String getDescription() { return description; }
    public ProductCategory getCategory() { return category; }
    public BigDecimal getPrice() { return price; }
    public int getStock() { return stock; }
    public String getImageUrl() { return imageUrl; }
    public Instant getCreatedAt() { return createdAt; }
}
