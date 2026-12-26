import { Link } from 'react-router'
import { Empty } from '../components/ui.jsx'
import { useTitle } from '../hooks.js'

export default function NotFound() {
  useTitle('Page introuvable')
  return (
    <div className="box not-found">
      <Empty heading="h1" title="Erreur 404 : cette page est passée au destructeur" image="/images/destructeur.webp">
        <p className="muted">L'adresse est incorrecte ou la page n'existe plus.</p>
        <div className="button-row"><Link className="button" to="/">Revenir à l'accueil</Link><Link className="button button-quiet" to="/produits">Voir les produits</Link></div>
      </Empty>
    </div>
  )
}
