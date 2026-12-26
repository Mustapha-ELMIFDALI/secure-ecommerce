package ma.enset.securecommerce.admin;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.Positive;
import ma.enset.securecommerce.common.PageResponse;
import ma.enset.securecommerce.order.OrderDtos.AdminOrderSummary;
import ma.enset.securecommerce.order.OrderDtos.UpdateStatusRequest;
import ma.enset.securecommerce.order.OrderService;
import ma.enset.securecommerce.security.AuthenticatedUser;
import ma.enset.securecommerce.security.CurrentUser;
import ma.enset.securecommerce.user.UserDtos.UserResponse;
import ma.enset.securecommerce.user.UserRepository;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/admin")
@PreAuthorize("hasRole('ADMIN')")
@Tag(name = "Administration", description = "Réservé au rôle ADMIN")
public class AdminController {
    private final UserRepository users;
    private final OrderService orders;

    public AdminController(UserRepository users, OrderService orders) {
        this.users = users;
        this.orders = orders;
    }

    @GetMapping("/users")
    @Operation(summary = "Lister les utilisateurs", description = "Rôle requis : ADMIN. Aucune empreinte de mot de passe n'est renvoyée.")
    @ApiResponse(responseCode = "200", description = "Page d'utilisateurs")
    @ApiResponse(responseCode = "400", description = "Paramètre invalide")
    @ApiResponse(responseCode = "401", description = "Jeton absent, invalide ou expiré")
    @ApiResponse(responseCode = "403", description = "Rôle ADMIN requis")
    PageResponse<UserResponse> users(@RequestParam(defaultValue = "0") @Min(0) @Max(10000) int page,
                                     @RequestParam(defaultValue = "20") @Min(1) @Max(50) int size) {
        return PageResponse.of(users.findAll(PageRequest.of(page, size, Sort.by("id"))).map(UserResponse::of));
    }

    @GetMapping("/orders")
    @Operation(summary = "Lister toutes les commandes", description = "Rôle requis : ADMIN.")
    @ApiResponse(responseCode = "200", description = "Page de commandes")
    @ApiResponse(responseCode = "400", description = "Paramètre invalide")
    @ApiResponse(responseCode = "401", description = "Jeton absent, invalide ou expiré")
    @ApiResponse(responseCode = "403", description = "Rôle ADMIN requis")
    PageResponse<AdminOrderSummary> orders(@RequestParam(defaultValue = "0") @Min(0) @Max(10000) int page,
                                           @RequestParam(defaultValue = "20") @Min(1) @Max(50) int size) {
        return orders.all(page, size);
    }

    @PatchMapping("/orders/{id}/status")
    @Operation(summary = "Changer le statut d'une commande", description = "Rôle requis : ADMIN. PAYEE_DEMO vers EXPEDIEE ou ANNULEE, puis EXPEDIEE vers LIVREE.")
    @ApiResponse(responseCode = "200", description = "Statut modifié")
    @ApiResponse(responseCode = "400", description = "Statut inconnu")
    @ApiResponse(responseCode = "401", description = "Jeton absent, invalide ou expiré")
    @ApiResponse(responseCode = "403", description = "Rôle ADMIN requis")
    @ApiResponse(responseCode = "404", description = "Commande introuvable")
    @ApiResponse(responseCode = "409", description = "Transition non autorisée")
    AdminOrderSummary status(@CurrentUser AuthenticatedUser admin, @PathVariable @Positive Long id,
                             @Valid @RequestBody UpdateStatusRequest request) {
        return orders.changeStatus(admin.id(), id, request.status());
    }
}
