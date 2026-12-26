# Frontend

React 19, React Router, Vite. Icônes Lucide, police Plus Jakarta Sans servie par le site. Aucune ressource externe.

```bash
npm ci
npm run dev      # http://localhost:5173, seule origine acceptée par l'API
npm run lint
npm run build
```

- `src/api.js` : unique point d'appel de l'API (jeton, erreurs, session expirée).
- `src/shop.jsx` : panier lu dans l'API, favoris, produits consultés, messages.
- `src/offers.js` : sélection de la semaine, recommandations, produits complémentaires. Calcul local, sans prix barré ni remise inventée.
- `src/session.jsx` : session dans `sessionStorage`, effacée à la fermeture de l'onglet.
- `src/components/Guard.jsx` : masque les pages selon le rôle. C'est un confort d'affichage : l'autorisation est faite par l'API.
- `src/components/` : en-tête, menu, volet du panier, cartes de produit. `src/pages/` : une page par fichier.
- `public/images/` : 20 images WebP. Une fiche produit pointe vers `/images/<nom>.webp`.
- ESLint interdit `dangerouslySetInnerHTML`.
- `nginx.conf.template` : Content-Security-Policy et autres en-têtes de sécurité.

## Affichage selon la largeur

| Largeur | Menu | Panier |
|---|---|---|
| 1280 px et plus | Colonne de 220 px | Colonne de 320 px, repliable |
| 768 à 1279 px | Icônes, menu complet en volet | Volet |
| Moins de 768 px | Volet et barre de navigation en bas | Volet |

## Données gardées dans le navigateur

Les favoris et les produits consultés restent dans `localStorage`, séparés par compte. Ils ne sont pas envoyés à l'API et s'effacent depuis la page Paramètres.
