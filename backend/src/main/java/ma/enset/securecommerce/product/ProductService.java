package ma.enset.securecommerce.product;

import ma.enset.securecommerce.common.NotFoundException;
import ma.enset.securecommerce.common.PageResponse;
import ma.enset.securecommerce.product.ProductDtos.ProductRequest;
import ma.enset.securecommerce.product.ProductDtos.ProductResponse;
import ma.enset.securecommerce.security.SecurityAudit;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.EnumSet;
import java.util.Set;

@Service
public class ProductService {
    private final ProductRepository products;
    private final SecurityAudit audit;

    public ProductService(ProductRepository products, SecurityAudit audit) {
        this.products = products;
        this.audit = audit;
    }

    @Transactional(readOnly = true)
    public PageResponse<ProductResponse> search(String search, ProductCategory category, ProductSort sort, int page, int size) {
        Set<ProductCategory> categories = category == null ? EnumSet.allOf(ProductCategory.class) : EnumSet.of(category);
        Page<Product> found = sort == ProductSort.MEILLEURES_VENTES
                ? products.searchBestSellers(search.strip(), categories, PageRequest.of(page, size))
                : products.search(search.strip(), categories, PageRequest.of(page, size, sort.toSort()));
        return PageResponse.of(found.map(ProductResponse::of));
    }

    @Transactional(readOnly = true)
    public ProductResponse get(Long id) {
        return ProductResponse.of(find(id));
    }

    @Transactional
    public ProductResponse create(ProductRequest request, Long adminId) {
        Product product = products.save(new Product(request));
        audit.log("PRODUCT_CREATED", adminId, "produit=" + product.getId());
        return ProductResponse.of(product);
    }

    @Transactional
    public ProductResponse update(Long id, ProductRequest request, Long adminId) {
        Product product = find(id);
        product.apply(request);
        audit.log("PRODUCT_UPDATED", adminId, "produit=" + id);
        return ProductResponse.of(product);
    }

    @Transactional
    public void delete(Long id, Long adminId) {
        products.delete(find(id));
        audit.log("PRODUCT_DELETED", adminId, "produit=" + id);
    }

    private Product find(Long id) {
        return products.findById(id).orElseThrow(() -> new NotFoundException("Produit introuvable."));
    }
}
