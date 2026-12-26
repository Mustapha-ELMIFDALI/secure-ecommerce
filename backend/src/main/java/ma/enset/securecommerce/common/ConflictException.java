package ma.enset.securecommerce.common;

/** Règle métier non respectée (stock insuffisant, e-mail déjà pris, panier vide...). */
public class ConflictException extends RuntimeException {
    public ConflictException(String message) {
        super(message);
    }
}
