package ma.enset.securecommerce.cart;

import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;

import java.math.BigDecimal;
import java.util.List;

public final class CartDtos {
    private CartDtos() {
    }

    /** Pas de prix ici : il est toujours lu en base. */
    @Schema(additionalProperties = Schema.AdditionalPropertiesValue.FALSE)
    public record AddItemRequest(
            @NotNull @Positive @Schema(example = "1") Long productId,
            @NotNull @Min(1) @Max(CartItem.MAX_QUANTITY) @Schema(example = "2") Integer quantity) {
    }

    @Schema(additionalProperties = Schema.AdditionalPropertiesValue.FALSE)
    public record UpdateItemRequest(
            @NotNull @Min(1) @Max(CartItem.MAX_QUANTITY) @Schema(example = "3") Integer quantity) {
    }

    public record CartItemResponse(Long id, Long productId, String productName,
                                   @Schema(types = {"string", "null"}) String imageUrl, BigDecimal unitPrice,
                                   int availableStock, int quantity, BigDecimal lineTotal) {
        static CartItemResponse of(CartItem item) {
            var product = item.getProduct();
            return new CartItemResponse(item.getId(), product.getId(), product.getName(), product.getImageUrl(), product.getPrice(),
                    product.getStock(), item.getQuantity(), product.getPrice().multiply(BigDecimal.valueOf(item.getQuantity())));
        }
    }

    public record CartResponse(List<CartItemResponse> items, BigDecimal total) {
        static CartResponse of(List<CartItem> items) {
            List<CartItemResponse> lines = items.stream().map(CartItemResponse::of).toList();
            return new CartResponse(lines, lines.stream().map(CartItemResponse::lineTotal).reduce(BigDecimal.ZERO, BigDecimal::add));
        }
    }
}
