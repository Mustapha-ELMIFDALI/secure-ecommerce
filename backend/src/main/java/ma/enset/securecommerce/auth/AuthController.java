package ma.enset.securecommerce.auth;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.security.SecurityRequirements;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import ma.enset.securecommerce.auth.AuthDtos.LoginRequest;
import ma.enset.securecommerce.auth.AuthDtos.RegisterRequest;
import ma.enset.securecommerce.auth.AuthDtos.TokenResponse;
import ma.enset.securecommerce.security.AuthenticatedUser;
import ma.enset.securecommerce.security.CurrentUser;
import ma.enset.securecommerce.user.UserDtos.UserResponse;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/auth")
@Tag(name = "Authentification")
public class AuthController {
    private final AuthService service;

    public AuthController(AuthService service) {
        this.service = service;
    }

    @PostMapping("/register")
    @ResponseStatus(HttpStatus.CREATED)
    @SecurityRequirements
    @Operation(summary = "Créer un compte USER", description = "Accès public. Le rôle ne peut pas être choisi par le client.")
    @ApiResponse(responseCode = "201", description = "Compte créé")
    @ApiResponse(responseCode = "400", description = "Données invalides ou champ inconnu")
    @ApiResponse(responseCode = "409", description = "Adresse déjà utilisée")
    @ApiResponse(responseCode = "429", description = "Trop de tentatives")
    UserResponse register(@Valid @RequestBody RegisterRequest request, HttpServletRequest http) {
        return service.register(request, http.getRemoteAddr());
    }

    @PostMapping("/login")
    @SecurityRequirements
    @Operation(summary = "Se connecter", description = "Accès public. Limité en nombre de tentatives par compte et par adresse IP.")
    @ApiResponse(responseCode = "200", description = "Jeton JWT")
    @ApiResponse(responseCode = "400", description = "Données invalides")
    @ApiResponse(responseCode = "401", description = "Identifiants incorrects")
    @ApiResponse(responseCode = "429", description = "Trop de tentatives")
    TokenResponse login(@Valid @RequestBody LoginRequest request, HttpServletRequest http) {
        return service.login(request, http.getRemoteAddr());
    }

    @PostMapping("/logout")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @Operation(summary = "Se déconnecter", description = "Rôle requis : USER ou ADMIN. Révoque tous les jetons du compte côté serveur.")
    @ApiResponse(responseCode = "204", description = "Jetons révoqués")
    @ApiResponse(responseCode = "401", description = "Jeton absent, invalide ou expiré")
    void logout(@CurrentUser AuthenticatedUser user) {
        service.logout(user.id());
    }
}
