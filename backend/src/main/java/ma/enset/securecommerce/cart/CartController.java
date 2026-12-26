package ma.enset.securecommerce.cart;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Positive;
import ma.enset.securecommerce.cart.CartDtos.AddItemRequest;
import ma.enset.securecommerce.cart.CartDtos.CartItemResponse;
import ma.enset.securecommerce.cart.CartDtos.CartResponse;
import ma.enset.securecommerce.cart.CartDtos.UpdateItemRequest;
import ma.enset.securecommerce.security.AuthenticatedUser;
import ma.enset.securecommerce.security.CurrentUser;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/cart")
@Tag(name = "Panier", description = "Panier de l'utilisateur connecté")
public class CartController {
    private final CartService service;

    public CartController(CartService service) {
        this.service = service;
    }

    @GetMapping
    @Operation(summary = "Consulter son panier", description = "Rôle requis : USER ou ADMIN.")
    @ApiResponse(responseCode = "200", description = "Panier")
    @ApiResponse(responseCode = "401", description = "Jeton absent, invalide ou expiré")
    CartResponse get(@CurrentUser AuthenticatedUser user) {
        return service.get(user.id());
    }

    @PostMapping("/items")
    @ResponseStatus(HttpStatus.CREATED)
    @Operation(summary = "Ajouter un produit au panier", description = "Rôle requis : USER ou ADMIN. Si le produit est déjà présent, les quantités s'additionnent.")
    @ApiResponse(responseCode = "201", description = "Article ajouté")
    @ApiResponse(responseCode = "400", description = "Données invalides ou champ inconnu")
    @ApiResponse(responseCode = "401", description = "Jeton absent, invalide ou expiré")
    @ApiResponse(responseCode = "404", description = "Produit introuvable")
    @ApiResponse(responseCode = "409", description = "Stock insuffisant ou quantité maximale dépassée")
    CartItemResponse add(@CurrentUser AuthenticatedUser user, @Valid @RequestBody AddItemRequest request) {
        return service.add(user.id(), request);
    }

    @PutMapping("/items/{id}")
    @Operation(summary = "Modifier une quantité", description = "Propriétaire uniquement. L'article d'un autre utilisateur répond 404.")
    @ApiResponse(responseCode = "200", description = "Quantité modifiée")
    @ApiResponse(responseCode = "400", description = "Données invalides ou champ inconnu")
    @ApiResponse(responseCode = "401", description = "Jeton absent, invalide ou expiré")
    @ApiResponse(responseCode = "404", description = "Article absent de votre panier")
    @ApiResponse(responseCode = "409", description = "Stock insuffisant")
    CartItemResponse update(@CurrentUser AuthenticatedUser user, @PathVariable @Positive Long id,
                            @Valid @RequestBody UpdateItemRequest request) {
        return service.update(user.id(), id, request);
    }

    @DeleteMapping("/items/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @Operation(summary = "Retirer un article", description = "Propriétaire uniquement. L'article d'un autre utilisateur répond 404.")
    @ApiResponse(responseCode = "204", description = "Article retiré")
    @ApiResponse(responseCode = "400", description = "Identifiant invalide")
    @ApiResponse(responseCode = "401", description = "Jeton absent, invalide ou expiré")
    @ApiResponse(responseCode = "404", description = "Article absent de votre panier")
    void remove(@CurrentUser AuthenticatedUser user, @PathVariable @Positive Long id) {
        service.remove(user.id(), id);
    }
}
