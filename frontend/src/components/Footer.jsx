import { CircleCheck } from 'lucide-react'
import { Link } from 'react-router'
import { CATEGORIES } from '../format.js'
import { Logo } from './Header.jsx'

const FACTS = [
  'Mots de passe hachés, jamais conservés en clair',
  'Chaque commande visible par son propriétaire seulement',
  'Prix et stock contrôlés par le serveur',
  'Déconnexion qui annule réellement la session',
]

export function TrustBanner() {
  return (
    <section className="trust" aria-labelledby="titre-engagements">
      <img src="/images/connexion.webp" alt="" width="900" height="1350" loading="lazy" />
      <div className="trust-text">
        <h2 id="titre-engagements">La boutique applique ce qu'elle vend.</h2>
        <p>Votre compte, votre panier et vos commandes sont protégés par des contrôles que nous avons écrits puis testés.</p>
        <Link className="button" to="/assistance#securite">Voir nos protections</Link>
      </div>
      <ul>{FACTS.map((fact) => <li key={fact}><CircleCheck aria-hidden="true" />{fact}</li>)}</ul>
    </section>
  )
}

const COLUMNS = {
  Boutique: [['/produits', 'Tous les produits'], ['/promotions', 'Promotions'], ['/nouveautes', 'Nouveautés'], ['/meilleures-ventes', 'Meilleures ventes']],
  Familles: Object.entries(CATEGORIES).map(([key, label]) => [`/categories/${key.toLowerCase()}`, label]),
  'Mon espace': [['/compte', 'Mon compte'], ['/commandes', 'Mes commandes'], ['/suivi', 'Suivi de commande'], ['/favoris', 'Mes favoris']],
  Assistance: [['/assistance#commande', 'Commander'], ['/assistance#livraison', 'Livraison et paiement'], ['/assistance#securite', 'Sécurité et données'], ['/assistance#projet', 'À propos du projet']],
}

export default function Footer() {
  return (
    <footer className="site-footer">
      <div className="footer-grid">
        <div className="footer-brand"><Logo /><p>Du matériel simple pour protéger vos comptes, vos données et vos papiers.</p></div>
        {Object.entries(COLUMNS).map(([title, links]) => (
          <nav key={title} aria-label={title}><h2>{title}</h2><ul>{links.map(([to, label]) => <li key={to}><Link to={to}>{label}</Link></li>)}</ul></nav>
        ))}
      </div>
      <div className="footer-legal">
        <p>Boutique fictive : aucun paiement réel, aucune livraison.</p>
        <p>Projet du module Sécurité des applications, ENSET Mohammedia.</p>
      </div>
    </footer>
  )
}
