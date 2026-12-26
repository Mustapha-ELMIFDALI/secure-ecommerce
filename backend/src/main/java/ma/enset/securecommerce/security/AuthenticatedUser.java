package ma.enset.securecommerce.security;

import ma.enset.securecommerce.user.Role;

/** Identité vérifiée de l'appelant, relue en base à chaque requête. */
public record AuthenticatedUser(Long id, String email, Role role) {
    public boolean isAdmin() {
        return role == Role.ADMIN;
    }
}
