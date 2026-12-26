package ma.enset.securecommerce.product;

import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import ma.enset.securecommerce.common.Patterns;

import java.math.BigDecimal;

public final class ProductDtos {
    private ProductDtos() {
    }

    public record ProductResponse(Long id, String name, String description, ProductCategory category,
                                  BigDecimal price, int stock, @Schema(types = {"string", "null"}) String imageUrl) {
        public static ProductResponse of(Product p) {
            return new ProductResponse(p.getId(), p.getName(), p.getDescription(), p.getCategory(),
                    p.getPrice(), p.getStock(), p.getImageUrl());
        }
    }

    @Schema(additionalProperties = Schema.AdditionalPropertiesValue.FALSE)
    public record ProductRequest(
            @NotNull @Size(min = 2, max = 120) @Pattern(regexp = Patterns.TEXT, message = "contient des caractères non autorisés")
            @Schema(example = "Clé de sécurité") String name,
            @NotNull @Size(min = 2, max = 1000) @Pattern(regexp = Patterns.TEXT, message = "contient des caractères non autorisés")
            @Schema(example = "Clé physique pour la double authentification.") String description,
            @NotNull ProductCategory category,
            @NotNull @DecimalMin("0.01") @DecimalMax("99999.99") @Digits(integer = 5, fraction = 2)
            @Schema(example = "349.00", multipleOf = 0.01) BigDecimal price,
            @NotNull @Min(0) @Max(100000) @Schema(example = "40") Integer stock,
            @Pattern(regexp = Patterns.IMAGE, message = "doit être une image locale de la forme /images/nom.webp")
            @Schema(types = {"string", "null"}, example = "/images/cle-usb-c.webp") String imageUrl) {
    }
}
