package ma.enset.securecommerce.product;

import org.springframework.data.domain.Sort;

/** Tris autorisés : le client choisit une valeur de la liste, jamais un nom de colonne. */
public enum ProductSort {
    NOUVEAUTES(Sort.by(Sort.Direction.DESC, "createdAt")),
    PRIX_CROISSANT(Sort.by("price")),
    PRIX_DECROISSANT(Sort.by(Sort.Direction.DESC, "price")),
    NOM(Sort.by("name"));

    private final Sort sort;

    ProductSort(Sort sort) {
        this.sort = sort;
    }

    public Sort toSort() {
        return sort.and(Sort.by("id"));
    }
}
