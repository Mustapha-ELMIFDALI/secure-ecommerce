import { Link } from 'react-router'
import { useTitle } from '../hooks.js'
import { useShop } from '../shop.jsx'
import { FAMILIES } from './Catalogue.jsx'

export default function Categories() {
  useTitle('Toutes les catégories')
  const { catalogue, products } = useShop()
  // Le catalogue partagé contient 50 produits au plus : au-delà, on n'affiche pas de nombre inexact.
  const complete = catalogue.data?.totalPages === 1
  return (
    <>
      <header className="page-head page-head-row"><div><h1>Toutes les catégories</h1><p className="muted">Quatre familles, selon ce que vous voulez protéger.</p></div><Link className="button button-quiet" to="/produits">Voir tous les produits</Link></header>
      <div className="family-list">
        {Object.entries(FAMILIES).map(([key, { title, lead }]) => {
          const slug = key.toLowerCase()
          const count = products.filter((p) => p.category === key).length
          return (
            <Link key={key} className={`banner banner-${slug}`} to={`/categories/${slug}`}>
              <img src={`/images/famille-${slug}.webp`} alt="" width="1280" height="853" />
              <span className="banner-text"><strong>{title}</strong><span>{lead}</span><span className="banner-action">{complete ? `Voir les ${count} produits` : 'Voir les produits'}</span></span>
            </Link>
          )
        })}
      </div>
    </>
  )
}
