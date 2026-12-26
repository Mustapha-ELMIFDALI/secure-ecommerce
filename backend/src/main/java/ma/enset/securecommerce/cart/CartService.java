package ma.enset.securecommerce.cart;

import ma.enset.securecommerce.cart.CartDtos.AddItemRequest;
import ma.enset.securecommerce.cart.CartDtos.CartItemResponse;
import ma.enset.securecommerce.cart.CartDtos.CartResponse;
import ma.enset.securecommerce.cart.CartDtos.UpdateItemRequest;
import ma.enset.securecommerce.common.ConflictException;
import ma.enset.securecommerce.common.NotFoundException;
import ma.enset.securecommerce.product.Product;
import ma.enset.securecommerce.product.ProductRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class CartService {
    private final CartItemRepository items;
    private final ProductRepository products;

    public CartService(CartItemRepository items, ProductRepository products) {
        this.items = items;
        this.products = products;
    }

    @Transactional(readOnly = true)
    public CartResponse get(Long userId) {
        return CartResponse.of(items.findByUserIdOrderById(userId));
    }

    @Transactional
    public CartItemResponse add(Long userId, AddItemRequest request) {
        Product product = products.findById(request.productId())
                .orElseThrow(() -> new NotFoundException("Produit introuvable."));
        CartItem item = items.findByUserIdAndProductId(userId, product.getId()).orElse(null);
        int quantity = request.quantity() + (item == null ? 0 : item.getQuantity());
        checkQuantity(product, quantity);
        if (item == null) {
            item = items.save(new CartItem(userId, product, quantity));
        } else {
            item.changeQuantity(quantity);
        }
        return CartItemResponse.of(item);
    }

    @Transactional
    public CartItemResponse update(Long userId, Long itemId, UpdateItemRequest request) {
        CartItem item = findOwned(userId, itemId);
        checkQuantity(item.getProduct(), request.quantity());
        item.changeQuantity(request.quantity());
        return CartItemResponse.of(item);
    }

    @Transactional
    public void remove(Long userId, Long itemId) {
        items.delete(findOwned(userId, itemId));
    }

    private CartItem findOwned(Long userId, Long itemId) {
        return items.findByIdAndUserId(itemId, userId)
                .orElseThrow(() -> new NotFoundException("Article introuvable dans votre panier."));
    }

    private static void checkQuantity(Product product, int quantity) {
        if (quantity > CartItem.MAX_QUANTITY) {
            throw new ConflictException("Maximum " + CartItem.MAX_QUANTITY + " exemplaires par article.");
        }
        if (quantity > product.getStock()) {
            throw new ConflictException("Stock insuffisant pour « " + product.getName() + " ».");
        }
    }
}
