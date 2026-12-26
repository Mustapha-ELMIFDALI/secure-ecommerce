package ma.enset.securecommerce.common;

/** Listes blanches partagées par les DTO d'entrée. */
public final class Patterns {
    /**
     * Texte libre sur une ligne : au moins un caractère visible, aucun caractère de contrôle (ASCII ou Unicode), ni chevrons.
     * Les intervalles équivalent à \p{Cc} : le contrat OpenAPI les publie, et tous les outils savent les lire.
     */
    public static final String TEXT = "^(?=.*\\S)[^\\x00-\\x1F\\x7F-\\x9F<>]+$";
    /** Recherche : lettres, chiffres, espaces et ponctuation courante. */
    public static final String SEARCH = "^[\\p{L}\\p{N} .,'’-]*$";
    /** Image servie par le frontend uniquement : aucune URL externe. */
    public static final String IMAGE = "^/images/[a-z0-9-]{1,80}\\.(svg|png|jpg|webp)$";

    private Patterns() {
    }
}
