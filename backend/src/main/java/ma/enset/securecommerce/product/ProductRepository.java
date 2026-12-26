package ma.enset.securecommerce.product;

import jakarta.persistence.LockModeType;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Collection;
import java.util.List;

public interface ProductRepository extends JpaRepository<Product, Long> {

    /** Requête paramétrée : le texte cherché est une valeur liée, jamais un morceau de SQL. */
    @Query("""
            select p from Product p
            where (lower(p.name) like lower(concat('%', :search, '%'))
                or lower(p.description) like lower(concat('%', :search, '%')))
              and p.category in :categories
            """)
    Page<Product> search(@Param("search") String search,
                         @Param("categories") Collection<ProductCategory> categories, Pageable pageable);

    /** Même recherche, classée par quantité commandée. Les commandes annulées ne comptent pas. */
    @Query("""
            select p from Product p
            where (lower(p.name) like lower(concat('%', :search, '%'))
                or lower(p.description) like lower(concat('%', :search, '%')))
              and p.category in :categories
            order by (select coalesce(sum(i.quantity), 0) from OrderItem i
                      where i.productNameSnapshot = p.name and i.order.status <> OrderStatus.ANNULEE) desc, p.id
            """)
    Page<Product> searchBestSellers(@Param("search") String search,
                                    @Param("categories") Collection<ProductCategory> categories, Pageable pageable);

    /** Verrouille les lignes le temps de la commande ; l'ordre fixe évite les interblocages. */
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select p from Product p where p.id in :ids order by p.id")
    List<Product> lockAllById(@Param("ids") Collection<Long> ids);
}
