package ma.enset.securecommerce.common;

/** Listes blanches partagées par les DTO d'entrée. */
public final class Patterns {
    /** Texte libre sur une ligne : au moins un caractère visible, aucun caractère de contrôle, ni chevrons. */
    public static final String TEXT = "^(?=.*\\S)[^\\p{Cntrl}<>]+$";
    /** Recherche : lettres, chiffres, espaces et ponctuation courante. */
    public static final String SEARCH = "^[\\p{L}\\p{N} .,'’-]*$";
    /** Image servie par le frontend uniquement : aucune URL externe. */
    public static final String IMAGE = "^/images/[a-z0-9-]{1,80}\\.(svg|png|jpg|webp)$";

    private Patterns() {
    }
}
