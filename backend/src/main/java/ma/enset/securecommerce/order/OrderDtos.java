package ma.enset.securecommerce.order;

import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import ma.enset.securecommerce.common.Patterns;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;

public final class OrderDtos {
    private OrderDtos() {
    }

    /** Livraison fictive. Ni prix, ni total, ni donnée bancaire : le contenu vient du panier enregistré côté serveur. */
    @Schema(additionalProperties = Schema.AdditionalPropertiesValue.FALSE)
    public record CreateOrderRequest(
            @NotNull @Size(min = 2, max = 80) @Pattern(regexp = Patterns.TEXT, message = "contient des caractères non autorisés")
            @Schema(example = "Alice Martin") String recipientName,
            @NotNull @Size(min = 5, max = 200) @Pattern(regexp = Patterns.TEXT, message = "contient des caractères non autorisés")
            @Schema(example = "12 rue des Exemples") String address,
            @NotNull @Size(min = 2, max = 80) @Pattern(regexp = Patterns.TEXT, message = "contient des caractères non autorisés")
            @Schema(example = "Mohammedia") String city) {
    }

    @Schema(additionalProperties = Schema.AdditionalPropertiesValue.FALSE)
    public record UpdateStatusRequest(@NotNull OrderStatus status) {
    }

    public record OrderSummary(Long id, BigDecimal total, OrderStatus status, Instant createdAt) {
        static OrderSummary of(Order order) {
            return new OrderSummary(order.getId(), order.getTotal(), order.getStatus(), order.getCreatedAt());
        }
    }

    public record AdminOrderSummary(Long id, String customerName, String customerEmail, BigDecimal total,
                                    OrderStatus status, Instant createdAt) {
        public static AdminOrderSummary of(Order order) {
            return new AdminOrderSummary(order.getId(), order.getUser().getName(), order.getUser().getEmail(),
                    order.getTotal(), order.getStatus(), order.getCreatedAt());
        }
    }

    public record OrderLine(String productName, BigDecimal unitPrice, int quantity, BigDecimal lineTotal) {
        static OrderLine of(OrderItem item) {
            return new OrderLine(item.getProductNameSnapshot(), item.getUnitPriceSnapshot(), item.getQuantity(),
                    item.getUnitPriceSnapshot().multiply(BigDecimal.valueOf(item.getQuantity())));
        }
    }

    public record OrderResponse(Long id, BigDecimal total, OrderStatus status, String recipientName, String address,
                                String city, Instant createdAt, List<OrderLine> items) {
        public static OrderResponse of(Order order) {
            return new OrderResponse(order.getId(), order.getTotal(), order.getStatus(), order.getRecipientName(),
                    order.getAddress(), order.getCity(), order.getCreatedAt(),
                    order.getItems().stream().map(OrderLine::of).toList());
        }
    }
}
