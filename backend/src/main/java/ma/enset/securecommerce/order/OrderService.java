package ma.enset.securecommerce.order;

import ma.enset.securecommerce.cart.CartItem;
import ma.enset.securecommerce.cart.CartItemRepository;
import ma.enset.securecommerce.common.ConflictException;
import ma.enset.securecommerce.common.NotFoundException;
import ma.enset.securecommerce.common.PageResponse;
import ma.enset.securecommerce.order.OrderDtos.AdminOrderSummary;
import ma.enset.securecommerce.order.OrderDtos.CreateOrderRequest;
import ma.enset.securecommerce.order.OrderDtos.OrderResponse;
import ma.enset.securecommerce.order.OrderDtos.OrderSummary;
import ma.enset.securecommerce.product.Product;
import ma.enset.securecommerce.product.ProductRepository;
import ma.enset.securecommerce.security.AuthenticatedUser;
import ma.enset.securecommerce.security.SecurityAudit;
import ma.enset.securecommerce.user.UserRepository;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@Service
public class OrderService {
    private final OrderRepository orders;
    private final CartItemRepository cartItems;
    private final ProductRepository products;
    private final UserRepository users;
    private final SecurityAudit audit;

    public OrderService(OrderRepository orders, CartItemRepository cartItems, ProductRepository products,
                        UserRepository users, SecurityAudit audit) {
        this.orders = orders;
        this.cartItems = cartItems;
        this.products = products;
        this.users = users;
        this.audit = audit;
    }

    /** Transforme le panier en commande. Prix et stock sont relus sous verrou, dans une seule transaction. */
    @Transactional
    public OrderResponse create(Long userId, CreateOrderRequest request) {
        // Les produits ne doivent pas être chargés ici : Hibernate garderait l'ancien stock malgré le verrou.
        List<CartItem> cart = cartItems.findByUserId(userId);
        if (cart.isEmpty()) {
            throw new ConflictException("Votre panier est vide.");
        }
        Map<Long, Integer> quantities = cart.stream()
                .collect(Collectors.toMap(item -> item.getProduct().getId(), CartItem::getQuantity));
        Order order = new Order(users.getReferenceById(userId), request.recipientName().strip(),
                request.address().strip(), request.city().strip());
        for (Product product : products.lockAllById(quantities.keySet())) {
            int quantity = quantities.get(product.getId());
            product.removeFromStock(quantity);
            order.addItem(product.getName(), product.getPrice(), quantity);
        }
        orders.save(order);
        cartItems.deleteAll(cart);
        audit.log("ORDER_CREATED", userId, "commande=" + order.getId());
        return OrderResponse.of(order);
    }

    @Transactional(readOnly = true)
    public List<OrderSummary> mine(Long userId) {
        return orders.findTop100ByUserIdOrderByIdDesc(userId).stream().map(OrderSummary::of).toList();
    }

    /** Règle d'accès : le propriétaire, ou un ADMIN. Sinon 404, pour ne pas révéler que la commande existe. */
    @Transactional(readOnly = true)
    public OrderResponse get(AuthenticatedUser caller, Long orderId) {
        var order = caller.isAdmin()
                ? orders.findWithItemsById(orderId)
                : orders.findByIdAndUserId(orderId, caller.id());
        return order.map(OrderResponse::of).orElseThrow(() -> new NotFoundException("Commande introuvable."));
    }

    @Transactional(readOnly = true)
    public PageResponse<AdminOrderSummary> all(int page, int size) {
        return PageResponse.of(orders.findAllWithUser(PageRequest.of(page, size, Sort.by(Sort.Direction.DESC, "id")))
                .map(AdminOrderSummary::of));
    }

    @Transactional
    public AdminOrderSummary changeStatus(Long adminId, Long orderId, OrderStatus status) {
        Order order = orders.findById(orderId).orElseThrow(() -> new NotFoundException("Commande introuvable."));
        order.changeStatus(status);
        audit.log("ORDER_STATUS_CHANGED", adminId, "commande=" + orderId + " statut=" + status);
        return AdminOrderSummary.of(order);
    }
}
