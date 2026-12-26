package ma.enset.securecommerce.order;

import java.util.Set;

public enum OrderStatus {
    PAYEE_DEMO, EXPEDIEE, LIVREE, ANNULEE;

    /** Transitions permises : une commande livrée ou annulée ne change plus. */
    public boolean canBecome(OrderStatus next) {
        return switch (this) {
            case PAYEE_DEMO -> Set.of(EXPEDIEE, ANNULEE).contains(next);
            case EXPEDIEE -> next == LIVREE;
            case LIVREE, ANNULEE -> false;
        };
    }
}
