package ma.enset.securecommerce.cart;

import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

/** Toutes les lectures passent par le propriétaire : l'identifiant seul ne suffit jamais (anti-BOLA). */
public interface CartItemRepository extends JpaRepository<CartItem, Long> {
    @EntityGraph(attributePaths = "product")
    List<CartItem> findByUserIdOrderById(Long userId);

    /** Sans charger les produits : la commande doit les lire pour la première fois sous verrou. */
    List<CartItem> findByUserId(Long userId);

    @EntityGraph(attributePaths = "product")
    Optional<CartItem> findByIdAndUserId(Long id, Long userId);

    Optional<CartItem> findByUserIdAndProductId(Long userId, Long productId);
}
