package ma.enset.securecommerce.order;

import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;

import java.math.BigDecimal;

@Entity
@Table(name = "order_items")
public class OrderItem {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    private Order order;
    private String productNameSnapshot;
    private BigDecimal unitPriceSnapshot;
    private int quantity;

    protected OrderItem() {
    }

    OrderItem(Order order, String productName, BigDecimal unitPrice, int quantity) {
        this.order = order;
        this.productNameSnapshot = productName;
        this.unitPriceSnapshot = unitPrice;
        this.quantity = quantity;
    }

    public Long getId() { return id; }
    public String getProductNameSnapshot() { return productNameSnapshot; }
    public BigDecimal getUnitPriceSnapshot() { return unitPriceSnapshot; }
    public int getQuantity() { return quantity; }
}
