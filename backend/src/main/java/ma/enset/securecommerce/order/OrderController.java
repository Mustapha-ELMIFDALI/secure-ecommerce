package ma.enset.securecommerce.order;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Positive;
import ma.enset.securecommerce.order.OrderDtos.CreateOrderRequest;
import ma.enset.securecommerce.order.OrderDtos.OrderResponse;
import ma.enset.securecommerce.order.OrderDtos.OrderSummary;
import ma.enset.securecommerce.security.AuthenticatedUser;
import ma.enset.securecommerce.security.CurrentUser;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.net.URI;
import java.util.List;

@RestController
@RequestMapping("/api/orders")
@Tag(name = "Commandes")
public class OrderController {
    private final OrderService service;

    public OrderController(OrderService service) {
        this.service = service;
    }

    @PostMapping
    @Operation(summary = "Commander le contenu de son panier", description = "Rôle requis : USER ou ADMIN. Paiement simulé. Les prix et le total sont calculés par le serveur.")
    @ApiResponse(responseCode = "201", description = "Commande créée")
    @ApiResponse(responseCode = "400", description = "Données invalides ou champ inconnu (prix, total...)")
    @ApiResponse(responseCode = "401", description = "Jeton absent, invalide ou expiré")
    @ApiResponse(responseCode = "409", description = "Panier vide ou stock insuffisant")
    ResponseEntity<OrderResponse> create(@CurrentUser AuthenticatedUser user, @Valid @RequestBody CreateOrderRequest request) {
        OrderResponse created = service.create(user.id(), request);
        return ResponseEntity.created(URI.create("/api/orders/" + created.id())).body(created);
    }

    @GetMapping
    @Operation(summary = "Lister ses commandes", description = "Rôle requis : USER ou ADMIN. Ne renvoie que les 100 dernières commandes de l'appelant.")
    @ApiResponse(responseCode = "200", description = "Commandes de l'appelant")
    @ApiResponse(responseCode = "401", description = "Jeton absent, invalide ou expiré")
    List<OrderSummary> mine(@CurrentUser AuthenticatedUser user) {
        return service.mine(user.id());
    }

    @GetMapping("/{id}")
    @Operation(summary = "Consulter une commande", description = "Propriétaire ou ADMIN. La commande d'un autre utilisateur répond 404.")
    @ApiResponse(responseCode = "200", description = "Détail de la commande")
    @ApiResponse(responseCode = "400", description = "Identifiant invalide")
    @ApiResponse(responseCode = "401", description = "Jeton absent, invalide ou expiré")
    @ApiResponse(responseCode = "404", description = "Commande introuvable ou appartenant à un autre utilisateur")
    OrderResponse get(@CurrentUser AuthenticatedUser user, @PathVariable @Positive Long id) {
        return service.get(user, id);
    }
}
