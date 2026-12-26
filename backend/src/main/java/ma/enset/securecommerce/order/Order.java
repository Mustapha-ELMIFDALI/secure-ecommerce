package ma.enset.securecommerce.order;

import jakarta.persistence.CascadeType;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.OneToMany;
import jakarta.persistence.Table;
import ma.enset.securecommerce.common.ConflictException;
import ma.enset.securecommerce.user.User;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "orders")
public class Order {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(updatable = false)
    private User user;
    @Column(updatable = false)
    private BigDecimal total = BigDecimal.ZERO;
    @Enumerated(EnumType.STRING)
    private OrderStatus status = OrderStatus.PAYEE_DEMO;
    @Column(updatable = false)
    private String recipientName;
    @Column(updatable = false)
    private String address;
    @Column(updatable = false)
    private String city;
    @Column(updatable = false)
    private Instant createdAt = Instant.now();
    @OneToMany(mappedBy = "order", cascade = CascadeType.PERSIST)
    private List<OrderItem> items = new ArrayList<>();

    protected Order() {
    }

    public Order(User user, String recipientName, String address, String city) {
        this.user = user;
        this.recipientName = recipientName;
        this.address = address;
        this.city = city;
    }

    /** Le total est recalculé ici, à partir du prix lu en base. */
    public void addItem(String productName, BigDecimal unitPrice, int quantity) {
        items.add(new OrderItem(this, productName, unitPrice, quantity));
        total = total.add(unitPrice.multiply(BigDecimal.valueOf(quantity)));
    }

    public void changeStatus(OrderStatus next) {
        if (!status.canBecome(next)) {
            throw new ConflictException("Passage de " + status + " à " + next + " impossible.");
        }
        status = next;
    }

    public Long getId() { return id; }
    public User getUser() { return user; }
    public BigDecimal getTotal() { return total; }
    public OrderStatus getStatus() { return status; }
    public String getRecipientName() { return recipientName; }
    public String getAddress() { return address; }
    public String getCity() { return city; }
    public Instant getCreatedAt() { return createdAt; }
    public List<OrderItem> getItems() { return items; }
}
