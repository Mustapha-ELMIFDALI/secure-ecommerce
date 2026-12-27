package ma.enset.securecommerce.common;

/** Listes blanches partagées par les DTO d'entrée. */
public final class Patterns {
    /**
     * Texte libre sur une ligne : au moins un caractère visible, aucun caractère de contrôle (ASCII ou Unicode), ni chevrons.
     * Sont aussi refusés les caractères invisibles : largeur nulle, sens d'écriture, séparateurs de ligne. Ils permettent
     * d'afficher un texte trompeur. Conséquence acceptée : un émoji composé, qui contient U+200D, est refusé.
     * Des intervalles plutôt que \p{Cc} et \p{Cf} : le contrat OpenAPI les publie, et tous les outils savent les lire.
     */
    public static final String TEXT = "^(?=.*\\S)[^\\x00-\\x1F\\x7F-\\x9F\\u00AD\\u061C\\u180E\\u200B-\\u200F\\u2028-\\u202E\\u2060-\\u206F\\uFEFF\\uFFF9-\\uFFFB<>]+$";
    /** Recherche : lettres, chiffres, espaces et ponctuation courante. */
    public static final String SEARCH = "^[\\p{L}\\p{N} .,'’-]*$";
    /** Image servie par le frontend uniquement : aucune URL externe. */
    public static final String IMAGE = "^/images/[a-z0-9-]{1,80}\\.(svg|png|jpg|webp)$";

    private Patterns() {
    }
}
