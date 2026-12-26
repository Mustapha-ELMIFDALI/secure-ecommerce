package ma.enset.securecommerce.user;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import ma.enset.securecommerce.security.AuthenticatedUser;
import ma.enset.securecommerce.security.CurrentUser;
import ma.enset.securecommerce.user.UserDtos.ChangePasswordRequest;
import ma.enset.securecommerce.user.UserDtos.UpdateProfileRequest;
import ma.enset.securecommerce.user.UserDtos.UserResponse;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/users/me")
@Tag(name = "Profil", description = "Compte de l'utilisateur connecté")
public class UserController {
    private final UserService service;

    public UserController(UserService service) {
        this.service = service;
    }

    @GetMapping
    @Operation(summary = "Consulter son profil", description = "Rôle requis : USER ou ADMIN.")
    @ApiResponse(responseCode = "200", description = "Profil")
    @ApiResponse(responseCode = "401", description = "Jeton absent, invalide ou expiré")
    UserResponse me(@CurrentUser AuthenticatedUser user) {
        return service.profile(user.id());
    }

    @PutMapping
    @Operation(summary = "Modifier son nom", description = "Rôle requis : USER ou ADMIN. Le rôle et l'e-mail ne sont pas modifiables.")
    @ApiResponse(responseCode = "200", description = "Profil mis à jour")
    @ApiResponse(responseCode = "400", description = "Données invalides ou champ inconnu")
    @ApiResponse(responseCode = "401", description = "Jeton absent, invalide ou expiré")
    UserResponse update(@CurrentUser AuthenticatedUser user, @Valid @RequestBody UpdateProfileRequest request) {
        return service.updateProfile(user.id(), request);
    }

    @PutMapping("/password")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @Operation(summary = "Changer son mot de passe", description = "Rôle requis : USER ou ADMIN. Révoque tous les jetons du compte.")
    @ApiResponse(responseCode = "204", description = "Mot de passe changé, reconnexion nécessaire")
    @ApiResponse(responseCode = "400", description = "Nouveau mot de passe refusé")
    @ApiResponse(responseCode = "401", description = "Jeton absent, invalide ou expiré")
    @ApiResponse(responseCode = "409", description = "Mot de passe actuel incorrect")
    @ApiResponse(responseCode = "429", description = "Trop de tentatives")
    void password(@CurrentUser AuthenticatedUser user, @Valid @RequestBody ChangePasswordRequest request) {
        service.changePassword(user.id(), request);
    }
}
