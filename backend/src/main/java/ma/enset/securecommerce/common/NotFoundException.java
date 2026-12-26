package ma.enset.securecommerce.common;

/** Ressource absente, ou appartenant à quelqu'un d'autre : la réponse est volontairement la même (404). */
public class NotFoundException extends RuntimeException {
    public NotFoundException(String message) {
        super(message);
    }
}
