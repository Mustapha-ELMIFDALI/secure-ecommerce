package ma.enset.securecommerce.product;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.security.SecurityRequirements;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;
import ma.enset.securecommerce.common.PageResponse;
import ma.enset.securecommerce.common.Patterns;
import ma.enset.securecommerce.product.ProductDtos.ProductRequest;
import ma.enset.securecommerce.product.ProductDtos.ProductResponse;
import ma.enset.securecommerce.security.AuthenticatedUser;
import ma.enset.securecommerce.security.CurrentUser;
import org.springframework.http.ResponseEntity;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import java.net.URI;

@RestController
@RequestMapping("/api/products")
@Tag(name = "Produits")
public class ProductController {
    private final ProductService service;

    public ProductController(ProductService service) {
        this.service = service;
    }

    @GetMapping
    @SecurityRequirements
    @Operation(summary = "Lister et rechercher les produits", description = "Accès public.")
    @ApiResponse(responseCode = "200", description = "Page de produits")
    @ApiResponse(responseCode = "400", description = "Paramètre invalide")
    PageResponse<ProductResponse> list(
            @RequestParam(defaultValue = "") @Size(max = 80) @Pattern(regexp = Patterns.SEARCH) String search,
            @RequestParam(required = false) ProductCategory category,
            @RequestParam(defaultValue = "NOUVEAUTES") ProductSort sort,
            @RequestParam(defaultValue = "0") @Min(0) @Max(10000) int page,
            @RequestParam(defaultValue = "12") @Min(1) @Max(50) int size) {
        return service.search(search, category, sort, page, size);
    }

    @GetMapping("/{id}")
    @SecurityRequirements
    @Operation(summary = "Consulter un produit", description = "Accès public.")
    @ApiResponse(responseCode = "200", description = "Produit")
    @ApiResponse(responseCode = "400", description = "Identifiant invalide")
    @ApiResponse(responseCode = "404", description = "Produit introuvable")
    ProductResponse get(@PathVariable @Positive Long id) {
        return service.get(id);
    }

    @PostMapping
    @PreAuthorize("hasRole('ADMIN')")
    @Operation(summary = "Ajouter un produit", description = "Rôle requis : ADMIN.")
    @ApiResponse(responseCode = "201", description = "Produit créé")
    @ApiResponse(responseCode = "400", description = "Données invalides ou champ inconnu")
    @ApiResponse(responseCode = "401", description = "Jeton absent, invalide ou expiré")
    @ApiResponse(responseCode = "403", description = "Rôle ADMIN requis")
    ResponseEntity<ProductResponse> create(@CurrentUser AuthenticatedUser admin, @Valid @RequestBody ProductRequest request) {
        ProductResponse created = service.create(request, admin.id());
        return ResponseEntity.created(URI.create("/api/products/" + created.id())).body(created);
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    @Operation(summary = "Modifier un produit", description = "Rôle requis : ADMIN.")
    @ApiResponse(responseCode = "200", description = "Produit modifié")
    @ApiResponse(responseCode = "400", description = "Données invalides ou champ inconnu")
    @ApiResponse(responseCode = "401", description = "Jeton absent, invalide ou expiré")
    @ApiResponse(responseCode = "403", description = "Rôle ADMIN requis")
    @ApiResponse(responseCode = "404", description = "Produit introuvable")
    ProductResponse update(@CurrentUser AuthenticatedUser admin, @PathVariable @Positive Long id,
                           @Valid @RequestBody ProductRequest request) {
        return service.update(id, request, admin.id());
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @Operation(summary = "Supprimer un produit", description = "Rôle requis : ADMIN. Les commandes passées gardent le nom et le prix d'achat.")
    @ApiResponse(responseCode = "204", description = "Produit supprimé")
    @ApiResponse(responseCode = "400", description = "Identifiant invalide")
    @ApiResponse(responseCode = "401", description = "Jeton absent, invalide ou expiré")
    @ApiResponse(responseCode = "403", description = "Rôle ADMIN requis")
    @ApiResponse(responseCode = "404", description = "Produit introuvable")
    void delete(@CurrentUser AuthenticatedUser admin, @PathVariable @Positive Long id) {
        service.delete(id, admin.id());
    }
}
