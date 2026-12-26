package ma.enset.securecommerce.user;

import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import ma.enset.securecommerce.auth.AcceptablePassword;
import ma.enset.securecommerce.common.Patterns;

import java.time.Instant;

public final class UserDtos {
    private UserDtos() {
    }

    /** Vue publique d'un compte : ni empreinte de mot de passe, ni version de jeton. */
    public record UserResponse(Long id, String name, String email, Role role, Instant createdAt) {
        public static UserResponse of(User user) {
            return new UserResponse(user.getId(), user.getName(), user.getEmail(), user.getRole(), user.getCreatedAt());
        }
    }

    /** Seul le nom est modifiable : le rôle et l'e-mail n'existent pas dans ce DTO. */
    @Schema(additionalProperties = Schema.AdditionalPropertiesValue.FALSE)
    public record UpdateProfileRequest(
            @NotNull @Size(min = 2, max = 80) @Pattern(regexp = Patterns.TEXT, message = "contient des caractères non autorisés")
            @Schema(example = "Alice Martin") String name) {
    }

    @Schema(additionalProperties = Schema.AdditionalPropertiesValue.FALSE)
    public record ChangePasswordRequest(
            @NotNull @Size(min = 1, max = 64) @Schema(example = "ancienne-phrase-de-passe") String currentPassword,
            @NotNull @Size(min = 10, max = 64) @AcceptablePassword @Schema(example = "nouvelle-phrase-de-passe") String newPassword) {
    }
}
