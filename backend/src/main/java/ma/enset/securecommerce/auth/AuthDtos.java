package ma.enset.securecommerce.auth;

import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import ma.enset.securecommerce.common.Patterns;
import ma.enset.securecommerce.user.UserDtos.UserResponse;

public final class AuthDtos {
    /** Forme simple et volontairement stricte d'une adresse e-mail. */
    static final String EMAIL = "^[A-Za-z0-9._%+-]{1,64}@[A-Za-z0-9-]{1,63}(\\.[A-Za-z0-9-]{1,63}){0,3}\\.[A-Za-z]{2,24}$";

    private AuthDtos() {
    }

    /** Aucun champ "role" : tout compte créé ici est un compte USER. */
    @Schema(additionalProperties = Schema.AdditionalPropertiesValue.FALSE)
    public record RegisterRequest(
            @NotNull @Size(min = 2, max = 80) @Pattern(regexp = Patterns.TEXT, message = "contient des caractères non autorisés")
            @Schema(example = "Alice Martin") String name,
            @NotNull @Size(max = 254) @Email @Pattern(regexp = EMAIL, message = "n'est pas une adresse valide")
            @Schema(example = "alice@example.com") String email,
            @NotNull @Size(min = 10, max = 64) @AcceptablePassword
            @Schema(example = "une-phrase-de-passe-fictive") String password) {
        @Override
        public String toString() {
            return "RegisterRequest[masqué]";
        }
    }

    @Schema(additionalProperties = Schema.AdditionalPropertiesValue.FALSE)
    public record LoginRequest(
            @NotNull @Size(min = 1, max = 254) @Schema(example = "alice@example.com") String email,
            @NotNull @Size(min = 1, max = 64) @Schema(example = "une-phrase-de-passe-fictive") String password) {
        @Override
        public String toString() {
            return "LoginRequest[masqué]";
        }
    }

    public record TokenResponse(String accessToken, String tokenType, long expiresInSeconds, UserResponse user) {
    }
}
