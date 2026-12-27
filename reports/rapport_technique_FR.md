# Audit offensif et sécurisation d'une application Web et de ses API REST

**Projet de module n° 1 : Secure E-Commerce**

Université Hassan II de Casablanca
École Normale Supérieure de l'Enseignement Technique, ENSET Mohammedia

Module : Sécurité des applications
Cycle d'ingénieurs : Informatique et Confiance Numérique
Master : Systèmes Distribués et Intelligence Artificielle

Réalisé par : Mustapha Elmifdali, Oussama Felouach, Ayoub Elhouani

Année universitaire : 2026-2027 (à confirmer par le groupe)

## Résumé

Secure E-Commerce est une boutique de démonstration qui vend du matériel de sécurité. Elle comprend une API REST en Spring Boot, une base PostgreSQL et une interface React. Le projet sert de support à une démarche complète : modéliser les menaces, protéger l'application, l'attaquer, corriger, puis vérifier.

Seize menaces ont été décrites avec STRIDE et neuf scénarios offensifs ont été joués. Semgrep, Schemathesis et OWASP ZAP ont complété ces tests. L'audit a confirmé quatre défauts réels, dont une survente par commandes simultanées. Les quatre sont corrigés et vérifiés. Sur 28 exigences OWASP ASVS contrôlées, 24 sont conformes. L'audit manuel avec Burp Suite a confirmé le refus de cinq attaques.

**Mots-clés :** sécurité applicative, API REST, STRIDE, OWASP, JWT, contrôle d'accès, DAST, SAST, ASVS.

## 1. Contexte et objectifs

Une API REST expose directement les données et les règles d'une application. Un oubli dans un contrôle d'accès suffit pour qu'un utilisateur lise les données d'un autre. Le sujet demande de développer une application simple, puis de jouer les deux rôles : l'attaquant et le défenseur.

Nos objectifs étaient les suivants :

1. Concevoir une application simple, avec deux rôles et des ressources qui ont un propriétaire.
2. Identifier les actifs, les surfaces d'attaque et les menaces avant de tester.
3. Mener un audit manuel et automatisé, puis trier les résultats.
4. Corriger les défauts confirmés et prouver chaque correction.
5. Situer l'application par rapport à OWASP ASVS.

Le sujet précise qu'une interface complexe n'est pas demandée. Nous avons soigné la nôtre pour la démonstration, sans que cela change les règles de sécurité : toutes les décisions sont prises par l'API.

## 2. Présentation et périmètre

La boutique propose douze produits répartis en quatre familles : authentification, confidentialité, stockage sécurisé et protection physique. Le paiement est simulé. Aucune carte bancaire n'est demandée et rien n'est livré.

*Tableau 1 : Rôles et droits*

| Rôle | Droits |
|---|---|
| Visiteur | Consulter et rechercher les produits, créer un compte |
| USER | Gérer son panier, commander, consulter ses propres commandes, modifier son profil |
| ADMIN | Gérer le catalogue, consulter toutes les commandes et changer leur statut, lister les utilisateurs |

Les « ressources associées à un propriétaire » du sujet sont les articles du panier (création, lecture, modification, suppression) et les commandes (création, lecture).

Le périmètre de l'audit couvre le navigateur, le frontend, l'API et la base de données. Tout fonctionne sur la machine locale avec des données fictives.

## 3. Architecture applicative et technologies

![Architecture de Secure E-Commerce](../docs/evidence/diagrammes/architecture.png)

*Figure 1 : Architecture de Secure E-Commerce*

Le navigateur charge l'interface depuis nginx, puis appelle l'API directement. Les deux adresses sont des origines différentes : la règle CORS est donc nécessaire et peut être testée. L'API et le frontend n'écoutent que sur `127.0.0.1`, et la base de données n'ouvre aucun port.

*Tableau 2 : Technologies utilisées*

| Composant | Technologie | Version |
|---|---|---|
| API | Java, Spring Boot, Spring Security | 21, 4.2.1 |
| Jetons | Spring Security OAuth2 Resource Server, HS256 | fournie par Spring Boot |
| Base de données | PostgreSQL, migrations Flyway | 17 |
| Documentation | springdoc-openapi, Swagger UI | 3.3.1 |
| Interface | React, React Router, Vite | 19.3, 8.5, 8.4 |
| Exécution | Docker Compose, nginx sans privilège root | |

Quelques choix que nous devons savoir justifier :

*Tableau 3 : Choix techniques et raisons*

| Choix | Raison |
|---|---|
| Aucun rôle dans le JWT | Le rôle est relu en base à chaque requête. Un changement agit tout de suite. |
| Champ `ver` dans le JWT | Il est comparé à une version stockée avec le compte. La déconnexion révoque donc vraiment les jetons. |
| Réponse 404 pour la ressource d'un autre | Une réponse 403 révélerait que la ressource existe. |
| Champs JSON inconnus refusés | Un client ne peut pas ajouter `role`, `price` ou `total`. |
| Pas de protection CSRF | Aucun cookie n'est utilisé. Le navigateur n'envoie jamais le jeton tout seul. |

## 4. Fonctionnalités développées

L'interface reprend l'organisation d'une boutique classique : menu à gauche, produits au centre, panier à droite.

![Page d'accueil](../docs/evidence/interface/01-accueil.png)

*Figure 2 : Page d'accueil*

![Catalogue avec filtres par famille, prix et stock](../docs/evidence/interface/02-catalogue.png)

*Figure 3 : Catalogue avec filtres par famille, prix et stock*

- **Visiteur** : accueil, catalogue avec filtres et tris, fiche produit, favoris, inscription et connexion.
- **USER** : panier, commande en trois étapes, historique, suivi, profil et changement de mot de passe.
- **ADMIN** : gestion des produits, des commandes et liste des utilisateurs.

![Panier d'un client connecté](../docs/evidence/interface/05-panier.png)

*Figure 4 : Panier d'un client connecté*

![Administration du catalogue](../docs/evidence/interface/09-admin-produits.png)

*Figure 5 : Administration du catalogue*

Les pages s'adaptent à la tablette et au téléphone. Un parcours automatique dans Chrome vérifie 31 points : filtres, panier, commande, administration, liens et affichage mobile. Il se termine sans échec ni erreur dans la console.

![Accueil sur téléphone](../docs/evidence/interface/12-mobile-accueil.png)

*Figure 6 : Accueil sur téléphone*

L'interface ne montre que des informations vraies. L'API ne gère pas de remise : les « Offres spéciales » mettent donc en avant quatre produits, renouvelés chaque lundi, sans prix barré. Il n'y a ni avis client ni certification inventés.

## 5. Modèle de données et API REST

![Modèle de données](../docs/evidence/diagrammes/modele-donnees.png)

*Figure 7 : Modèle de données*

La base impose aussi ses propres règles : e-mail unique, rôle limité à deux valeurs, prix positif, stock jamais négatif, quantité de 1 à 20. Une commande garde le nom et le prix de chaque produit au moment de l'achat.

L'API compte 21 opérations. Les principales sont :

*Tableau 4 : Principales opérations de l'API*

| Opération | Accès |
|---|---|
| `POST /api/auth/register`, `POST /api/auth/login` | Publique |
| `GET /api/products`, `GET /api/products/{id}` | Publique |
| `POST`, `PUT`, `DELETE` sur `/api/products` | ADMIN |
| `GET /api/cart`, `POST /api/cart/items` | Connecté |
| `PUT`, `DELETE /api/cart/items/{id}` | Propriétaire |
| `GET /api/orders/{id}` | Propriétaire ou ADMIN |
| `GET /api/admin/users`, `GET /api/admin/orders` | ADMIN |

La liste complète, les règles de validation et des exemples réels sont dans `docs/api-documentation.md`. Le contrat OpenAPI est enregistré dans `docs/openapi.json`.

![Traitement d'une commande](../docs/evidence/diagrammes/sequence-commande.png)

*Figure 8 : Traitement d'une commande*

Le client n'envoie que son adresse. Le serveur relit le panier, verrouille les produits, contrôle le stock et calcule le total.

## 6. Actifs sensibles et surfaces d'attaque

*Tableau 5 : Actifs sensibles*

| Actif | Besoin principal | Emplacement |
|---|---|---|
| Mots de passe | Confidentialité | Empreintes BCrypt en base |
| Clé de signature des jetons | Confidentialité | Variable d'environnement, hors de Git |
| Jetons JWT | Confidentialité | `sessionStorage` du navigateur |
| Noms, e-mails, adresses | Confidentialité | Base de données |
| Prix, stock, commandes | Intégrité | Base de données |
| Rôle ADMIN | Intégrité | Base de données |

*Tableau 6 : Surfaces d'attaque et protections*

| Surface d'attaque | Exposition | Protection |
|---|---|---|
| Inscription et connexion | Publique | Validation, limitation des tentatives, message unique |
| Recherche de produits | Publique | Liste blanche de caractères, requête paramétrée |
| Panier, commandes, profil | Avec jeton | Contrôle du propriétaire dans la requête SQL |
| Administration | Jeton et rôle ADMIN | Règle par URL et annotation `@PreAuthorize` |
| Actuator et Swagger | Technique | Seul `health` est ouvert ; Swagger est désactivé par défaut |

## 7. Modélisation des menaces STRIDE

Seize menaces ont été décrites. Chacune est reliée à une protection et à un test. Le tableau présente les principales. La liste complète est dans `docs/threat-model-stride.md`.

*Tableau 7 : Principales menaces STRIDE*

| Id | Catégorie STRIDE | Scénario | Protection | Priorité |
|---|---|---|---|---|
| M01 | Spoofing | Essais répétés de mots de passe | 5 essais par compte et par IP sur 15 minutes | Haute |
| M02 | Spoofing | Jeton modifié ou signé avec une autre clé | HS256 imposé, signature, dates, émetteur et audience contrôlés | Haute |
| M04 | Tampering | Total ou prix ajouté dans la requête | Prix lu en base, champ inconnu refusé | Haute |
| M05 | Tampering | Deux commandes simultanées sur les dernières unités | Verrou en base | Moyenne |
| M06 | Tampering | Syntaxe SQL dans la recherche | Requête paramétrée, liste blanche | Haute |
| M08 | Repudiation | Un ADMIN nie une suppression | Journal de sécurité avec l'identifiant du compte | Basse |
| M09 | Information Disclosure | Bob change un identifiant pour lire la commande d'Alice | Recherche par identifiant et propriétaire | Haute |
| M14 | Denial of Service | Requêtes mal formées qui remplissent le journal | Réponse 400 sans trace | Moyenne |
| M15 | Elevation of Privilege | Un USER appelle une route ADMIN | Refus par défaut, double contrôle du rôle | Haute |
| M16 | Elevation of Privilege | Inscription avec `"role": "ADMIN"` | Champ refusé | Haute |

La priorité vient d'un score : vraisemblance (1 à 3) multipliée par impact (1 à 3), évalué **sans** protection. Ce classement a fixé l'ordre des scénarios d'audit.

## 8. Méthodologie d'audit et environnement

1. **Préparer.** Comptes fictifs, instances jetables du même code, neuf scénarios écrits à l'avance.
2. **Attaquer.** Scénarios offensifs, puis outils automatiques.
3. **Trier.** Chaque alerte est reproduite à la main avant d'être retenue.
4. **Corriger.** Une correction, un test qui la prouve.
5. **Rejouer.** Tous les tests sont relancés sur la version corrigée.

*Tableau 8 : Outils et versions*

| Outil | Approche | Version |
|---|---|---|
| Burp Suite Community | Test manuel | 2026.11.3 |
| OWASP ZAP | DAST | 2.17.1 |
| Semgrep | SAST | 1.189.0 |
| Schemathesis | Test du contrat OpenAPI | 4.36.5 |
| JUnit et Testcontainers | Tests d'intégration sur une vraie base PostgreSQL | |
| OWASP ASVS | Référentiel de vérification | 5.0.0 |

*Tableau 9 : Comptes de test fictifs*

| Compte fictif | Rôle | Usage |
|---|---|---|
| `admin@example.com` | ADMIN | Témoins positifs, analyse ZAP |
| `alice@example.com`, `bob@example.com` | USER | Démonstration, accès croisés |

Trois passes ont été faites le 26 décembre 2026. La troisième porte sur la version finale. L'audit manuel avec Burp Suite a été fait le 27 décembre sur cette même version, dans l'instance de démonstration.

## 9. Scénarios offensifs

*Tableau 10 : Scénarios offensifs et résultats*

| Id | Scénario | Résultat sur la version finale |
|---|---|---|
| SC-01 | IDOR / BOLA : lire la commande d'un autre | 404 |
| SC-02 | Escalade horizontale : modifier le panier d'un autre | 404, panier intact |
| SC-03 | Escalade verticale : appeler les routes ADMIN | 403 |
| SC-04 | Jeton absent, altéré ou réutilisé après déconnexion | 401 |
| SC-05 | Essais répétés de mot de passe | 429 au sixième essai |
| SC-06 | Syntaxe SQL, balises HTML, caractère nul | 400 |
| SC-07 | CORS, Actuator, erreurs, en-têtes | Refus et réponses neutres |
| SC-08 | Prix, total ou quantité falsifiés | 400 ou 409 |
| SC-09 | Contrôle de l'alerte SQL de ZAP | Faux positif démontré |

Les 57 contrôles du script sont conformes. Exemple de requête et de réponse réelles pour SC-01, avec le jeton de B et la commande de A :

```text
GET /api/orders/1
404
{"detail":"Commande introuvable.","status":404,"title":"Not Found"}
```

## 10. Résultats Burp Suite

L'audit manuel a été fait le 27 décembre 2026 sur la version finale. Le proxy de Burp écoute sur `127.0.0.1:8899` et le navigateur intégré ouvre la boutique avec le compte de Bob. *Intercept* a d'abord suspendu la requête de connexion `POST /api/auth/login` (capture 08). Cinq requêtes ont ensuite été modifiées à la main, dans *Repeater* ou dans *Intercept*. Les cinq attaques ont été refusées.

*Tableau 11 : Attaques manuelles avec Burp Suite*

| Manipulation | Requête modifiée | Réponse | Captures |
|---|---|:-:|:-:|
| Lire la commande d'un autre | `GET /api/orders/4` devient `/3`, commande d'Alice, avec le jeton de Bob | 404 | 04, 05 |
| Appeler une route ADMIN | `GET /api/admin/users` avec le jeton de Bob | 403 | 06 |
| Falsifier un jeton | Premier caractère de la signature changé | 401 | 07 |
| Falsifier une quantité | `"quantity": 2` devient `-1` dans une requête interceptée | 400 | 09, 10 |
| Imposer un total | `"total": 1` ajouté à `POST /api/orders` | 400 | 11, 12 |

Un refus seul ne prouve rien. Nous avons donc vérifié chaque cause :

- **Commande.** Avec le même jeton, Bob obtient 200 pour sa propre commande.
- **Jeton.** Il a été refusé à 16 h 48, alors que le jeton d'origine était valable jusqu'à 16 h 53. La signature est donc bien la cause du refus.
- **Quantité.** La même requête, rejouée par script, passe avec 1 et échoue avec -1, 0 et 21. Le panier n'a pas changé.
- **Total.** Aucune commande n'a été créée en base. SC-08 montre que la même requête sans `total` est acceptée.

![Burp Repeater : Bob demande la commande d'Alice et reçoit 404](../docs/evidence/burp/05-idor-commande-alice-404.png)

*Figure 9 : Burp Repeater : Bob demande la commande d'Alice et reçoit 404*

![Burp HTTP history : à gauche la requête d'origine (quantité 2), à droite le refus de la version modifiée (-1)](../docs/evidence/burp/10-quantite-refusee-400.png)

*Figure 10 : Burp HTTP history : à gauche la requête d'origine (quantité 2), à droite le refus de la version modifiée (-1)*

Les douze captures sont dans `docs/evidence/burp/`, jetons masqués. La procédure pas à pas est en section 5 de `docs/security-test-plan.md`.

## 11. Résultats OWASP ZAP

ZAP a fait une analyse passive du frontend et une analyse active de l'API, à partir du contrat OpenAPI et avec un compte ADMIN fictif.

*Tableau 12 : Alertes OWASP ZAP avant et après correction*

| Alerte ZAP | Cible | Niveau | Passe 1 | Passe 3 | Conclusion |
|---|---|---|:-:|:-:|---|
| SQL Injection (40018) | API | Haut | 1 | 0 | Faux positif, démontré par SC-09 |
| Erreur serveur (100000) | API | Bas | 9 | 0 | VULN-02, corrigée |
| En-tête CORP absent ou trop large (90004) | API | Bas | 5 | 0 | VULN-04, corrigée |
| En-tête COEP absent (90004) | Frontend | Bas | 3 | 0 | VULN-04, corrigée |
| Commentaire suspect (10027) | Frontend | Information | 1 | 1 | Mot « admin » dans le JavaScript compilé, aucun secret |
| Contenu mis en cache (10049) | Frontend | Information | 5 | 5 | Fichiers publics seulement |
| Application web moderne (10109) | Frontend | Information | 1 | 2 | Simple constat |

La passe 3 a exécuté les mêmes règles que la passe 1, sans alerte de niveau bas ou plus.

**Le faux positif.** ZAP a comparé les réponses à deux adresses de livraison, l'une avec `AND 1=1`, l'autre avec `OR 1=1`. Elles différaient, mais parce que la première commande avait vidé le panier. Le scénario SC-09 le prouve : à panier égal, les deux valeurs donnent la même réponse et l'adresse est enregistrée comme un simple texte.

## 12. Résultats Semgrep

*Tableau 13 : Résultats Semgrep, passe 3*

| Partie analysée | Règles | Fichiers | Résultats |
|---|:-:|:-:|:-:|
| Backend Java | 152 | 56 | 0 |
| Frontend React | 107 | 36 | 0 |
| Docker et nginx | 56 | 7 | 0 |

Les jeux de règles couvrent Java, React, JWT, les secrets, Docker, nginx et l'OWASP Top 10. Il n'y a donc pas eu de portion de code signalée à corriger. Ce résultat ne prouve pas l'absence de défaut : la survente (VULN-01) est une erreur de logique que Semgrep ne pouvait pas voir.

## 13. Résultats Schemathesis

*Tableau 14 : Résultats Schemathesis par passe*

| Échecs uniques | Visiteur | USER | ADMIN |
|---|:-:|:-:|:-:|
| Passe 1 | 28 | 25 | 34 |
| Passe 2 | 5 | 4 | 8 |
| Passe 3, version finale | 5 | 3 | 5 |

La passe 1 a révélé des erreurs 500 (VULN-02) et des écarts entre le contrat et les réponses. La passe 2 a révélé l'acceptation de caractères de contrôle (VULN-03). La passe 3 a généré 5 097 cas de test. Ses échecs restants sont des choix assumés :

- `1.0` est refusé pour une quantité ou un stock, car l'API exige un vrai entier.
- Un mot de passe courant est refusé, règle que le contrat OpenAPI ne sait pas exprimer.
- `PUT /api/auth/register` répond 401 au lieu de 405, car l'authentification est vérifiée avant la méthode.

## 14. Matrice OWASP ASVS 5.0.0

Vingt-huit exigences ont été vérifiées, 24 sont conformes. Le tableau en présente quatorze. La matrice complète est dans `docs/asvs-matrix.md`.

*Tableau 15 : Extrait de la matrice ASVS 5.0.0*

| Domaine | Exigence | Test réalisé | Résultat |
|---|---|---|---|
| Authentification | 6.2.4 Refus des mots de passe courants | SC-06, JUnit | Conforme |
| Authentification | 6.3.1 Protection contre la force brute | SC-05, JUnit | Conforme |
| Authentification | 11.4.2 Hachage lent des mots de passe | JUnit, code | Conforme |
| Authentification | 6.3.3 Second facteur | Code | Non conforme |
| Contrôle d'accès | 8.2.1 Accès aux fonctions | SC-03, JUnit | Conforme |
| Contrôle d'accès | 8.2.2 Accès aux données (IDOR, BOLA) | SC-01, SC-02, JUnit | Conforme |
| Contrôle d'accès | 8.2.3 Accès aux champs (BOPLA) | SC-03, SC-08 | Conforme |
| Validation des entrées | 1.2.4 Requêtes paramétrées | SC-06, SC-09, Semgrep | Conforme |
| Validation des entrées | 2.2.1 Liste blanche et bornes | SC-06, SC-08, Schemathesis | Conforme |
| Gestion des tokens | 7.4.1 Fin de session effective | SC-04, JUnit | Conforme |
| Gestion des tokens | 9.1.2 Algorithmes autorisés | JUnit | Conforme |
| Configuration | 3.4.2 CORS restreint | SC-07, JUnit | Conforme |
| Configuration | 16.5.1 Erreurs neutres | SC-07, JUnit | Conforme |
| Configuration | 12.2.1 TLS | Configuration | Non conforme |

Les quatre écarts sont HSTS, TLS, le second facteur et la possibilité de savoir, à l'inscription, qu'une adresse existe déjà.

## 15. Vulnérabilités confirmées

*Tableau 16 : Vulnérabilités confirmées*

| Id | Catégorie OWASP 2025 | Composant | Description | Gravité |
|---|---|---|---|---|
| VULN-01 | A06 Insecure Design | `POST /api/orders` | Deux commandes simultanées vendent plus que le stock | Moyenne |
| VULN-02 | A10 Mishandling of Exceptional Conditions | Toutes les routes | Une requête mal formée provoque une erreur 500 | Moyenne |
| VULN-03 | A05 Injection | Champs de texte | Caractères de contrôle Unicode acceptés | Basse |
| VULN-04 | A02 Security Misconfiguration | En-têtes HTTP | CORP et COEP absents | Basse |

*Tableau 17 : Reproduction, preuve et impact*

| Id | Reproduction | Preuve | Impact |
|---|---|---|---|
| VULN-01 | Stock de 6. Deux clients commandent 4 unités au même instant | Test JUnit : `[201, 201]` au lieu de `[201, 409]` | Huit unités vendues pour six |
| VULN-02 | `GET /api/products?=false` | Réponse 500, Schemathesis et ZAP | Journal rempli par un visiteur anonyme |
| VULN-03 | Nom contenant U+009B dans `PUT /api/users/me` | Réponse 200, Schemathesis | Affichage trompeur dans certains terminaux |
| VULN-04 | `curl -I` sur l'API et sur le frontend | Alerte ZAP 90004 | Défense en profondeur incomplète |

Le détail de chaque vulnérabilité est dans le rapport d'audit, `reports/rapport_audit_FR.md`.

## 16. Corrections implémentées

**VULN-01.** Les produits étaient chargés avec le panier, avant la pose du verrou. Hibernate réutilisait cette copie périmée. Ils sont maintenant lus pour la première fois sous verrou :

```java
// Les produits ne doivent pas être chargés ici : Hibernate garderait l'ancien stock malgré le verrou.
List<CartItem> cart = cartItems.findByUserId(userId);
...
for (Product product : products.lockAllById(quantities.keySet())) {
    int quantity = quantities.get(product.getId());
    product.removeFromStock(quantity);
    order.addItem(product.getName(), product.getPrice(), quantity);
}
```

**VULN-02.** Le gestionnaire central traite ces requêtes comme des erreurs du client :

```java
@ExceptionHandler({InvalidParameterException.class, MultipartException.class})
ProblemDetail malformed() {
    return ProblemDetail.forStatusAndDetail(HttpStatus.BAD_REQUEST, "La requête est invalide.");
}
```

**VULN-03.** La liste blanche exclut tous les caractères de contrôle, et plus seulement ceux de l'ASCII :

```java
public static final String TEXT = "^(?=.*\\S)[^\\x00-\\x1F\\x7F-\\x9F<>]+$";
```

**VULN-04.** L'API envoie `Cross-Origin-Resource-Policy: same-origin` et nginx envoie `Cross-Origin-Embedder-Policy: require-corp`. Notre première valeur, `same-site`, était trop large : ZAP l'a signalée et nous l'avons renforcée.

## 17. Validation avant / après

*Tableau 18 : Matrice de validation avant / après*

| Test | Avant | Après |
|---|---|---|
| IDOR / BOLA | Attaque refusée dès la passe 1 : 404 | 404 |
| Accès administrateur | Attaque refusée dès la passe 1 : 403 | 403 |
| Injection SQL et HTML | Attaque refusée dès la passe 1 : 400 | 400 |
| Caractères de contrôle | **Acceptés : 200** | Refusés : 400 |
| Configuration CORS | Origine inconnue refusée dès la passe 1 : 403 | 403 |
| En-têtes CORP et COEP | **Absents** | Présents |
| Authentification JWT | Faux jetons refusés dès la passe 1 : 401 | 401 |
| Requêtes mal formées | **Erreur 500** | Erreur 400 neutre |
| Commandes simultanées | **`[201, 201]`, survente** | `[201, 409]` |

La modélisation des menaces a été faite avant le code. Les protections classiques étaient donc présentes dès la première version, et les attaques correspondantes n'ont jamais réussi. Nous l'écrivons tel quel, plutôt que d'affaiblir l'application pour obtenir un « avant » plus spectaculaire.

Au moins trois mécanismes sont implémentés et vérifiés, comme le demande le sujet : contrôle du propriétaire (SC-01, SC-02), contrôle des rôles (SC-03), validation et révocation des jetons (SC-04), limitation des tentatives (SC-05) et verrou sur le stock (JUnit). Les 18 tests d'intégration et les 57 contrôles offensifs passent sur la version finale.

## 18. Risques résiduels et limites

*Tableau 19 : Risques résiduels*

| Risque | Traitement proposé |
|---|---|
| Pas de TLS ni de HSTS, car l'application est locale | Serveur TLS avant toute mise en ligne |
| Jeton lisible par un script injecté | CSP stricte déjà en place ; à terme, cookie `HttpOnly` et protection CSRF |
| Compteurs de tentatives en mémoire | Compteurs partagés, par exemple dans Redis |
| Pas de second facteur | Second facteur pour les ADMIN |
| L'inscription révèle qu'une adresse existe | Réponse identique et confirmation par e-mail |
| Journal local, non signé | Serveur de journaux distinct |

Limites de notre travail : l'audit porte sur notre propre code, l'audit manuel avec Burp Suite se limite à cinq attaques et la résistance à une forte charge n'a pas été mesurée.

## 19. Répartition des contributions

**Proposition à valider par le groupe.** L'évaluation est individuelle : ce tableau doit refléter le travail réellement fait par chacun.

*Tableau 20 : Proposition de répartition du travail*

| Domaine | Responsable proposé | Contribution réelle |
|---|---|---|
| Backend, API et authentification | Mustapha Elmifdali | À compléter par le groupe |
| Corrections et validation ASVS | Mustapha Elmifdali | À compléter par le groupe |
| Frontend et intégration | Oussama Felouach | À compléter par le groupe |
| Base de données, architecture et OpenAPI | Oussama Felouach | À compléter par le groupe |
| STRIDE et plan de tests | Ayoub Elhouani | À compléter par le groupe |
| Audit Burp, ZAP, Semgrep et Schemathesis | Ayoub Elhouani | À compléter par le groupe |
| Rapport et présentation | Les trois membres | À compléter par le groupe |

## 20. Conclusion et perspectives

Modéliser les menaces avant d'écrire le code a évité les failles les plus connues. Cela n'a pas suffi : l'audit a trouvé quatre défauts que nous n'avions pas vus, dont une erreur de concurrence invisible pour les outils automatiques.

Nous retenons trois leçons. Un résultat d'outil doit toujours être vérifié : l'alerte la plus grave était fausse. Un bon score peut cacher un test qui n'a pas eu lieu : c'est arrivé deux fois pendant notre passe 3, avec Schemathesis puis avec ZAP. Enfin, une correction n'est terminée que lorsqu'un test la prouve.

Les prochaines étapes seraient l'ajout de TLS, un second facteur pour les administrateurs et le lancement automatique des tests à chaque modification du code.

## 21. Références

- OWASP Top 10:2025, https://owasp.org/Top10/2025/
- OWASP API Security Top 10, édition 2023, https://owasp.org/API-Security/editions/2023/en/0x11-t10/
- OWASP Application Security Verification Standard 5.0.0, https://github.com/OWASP/ASVS
- OWASP Web Security Testing Guide, https://owasp.org/www-project-web-security-testing-guide/
- Microsoft, modèle STRIDE, https://learn.microsoft.com/azure/security/develop/threat-modeling-tool-threats
- RFC 7519, JSON Web Token, https://www.rfc-editor.org/rfc/rfc7519
- RFC 9457, Problem Details for HTTP APIs, https://www.rfc-editor.org/rfc/rfc9457
- Documentation de Spring Security, https://docs.spring.io/spring-security/reference/
- Documentation de Schemathesis, https://schemathesis.readthedocs.io/
- Documentation de Semgrep, https://semgrep.dev/docs/
- Documentation d'OWASP ZAP, https://www.zaproxy.org/docs/
- Sujet du projet de module n° 1, Sécurité des applications, ENSET Mohammedia
