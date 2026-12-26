import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { api } from '../api.js'
import { CardSkeletons, Empty, ErrorState, ProductGrid } from '../components/ui.jsx'
import { useTitle } from '../hooks.js'
import { useShop } from '../shop.jsx'

export default function Favorites() {
  useTitle('Mes favoris')
  const { favorites, saveFavorites, products, catalogue } = useShop()
  const [extra, setExtra] = useState([])
  const ready = catalogue.data !== null
  const missing = ready ? favorites.filter((id) => !products.some((p) => p.id === id) && !extra.some((e) => e.id === id)) : []
  const missingKey = missing.join(',')

  // Favoris absents du catalogue déjà chargé : lus un par un, ou oubliés s'ils n'existent plus.
  useEffect(() => {
    if (!missingKey) return
    Promise.all(missingKey.split(',').map((id) => api(`/api/products/${id}`)
      .then((product) => ({ id: product.id, product }))
      .catch(() => ({ id: Number(id), product: null }))))
      .then((found) => setExtra((previous) => [...previous, ...found]))
  }, [missingKey])

  const list = favorites.map((id) => products.find((p) => p.id === id) ?? extra.find((e) => e.id === id)?.product).filter(Boolean)
  const waiting = catalogue.loading || (missing.length > 0 && list.length === 0)
  return (
    <>
      <header className="page-head page-head-row">
        <div><h1>Mes favoris</h1><p className="muted">Cette liste est gardée sur cet appareil.</p></div>
        {list.length > 0 && <button type="button" className="button button-quiet" onClick={() => saveFavorites([])}>Vider la liste</button>}
      </header>
      {favorites.length > 0 && waiting && <CardSkeletons count={Math.min(8, favorites.length)} />}
      {catalogue.error && <ErrorState error={catalogue.error} onRetry={catalogue.reload} />}
      {list.length > 0 && <><h2 className="sr-only">Produits favoris</h2><ProductGrid products={list} /></>}
      {list.length === 0 && !waiting && !catalogue.error && (
        <div className="box"><Empty title="Aucun favori pour le moment"><p className="muted">Touchez le cœur d'un produit pour le retrouver ici.</p><Link className="button" to="/produits">Découvrir les produits</Link></Empty></div>
      )}
    </>
  )
}
