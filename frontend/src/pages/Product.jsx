import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { api } from '../api.js'
import { ErrorState, Field, Loading, Notice, ProductImage, Stock } from '../components/ui.jsx'
import { CATEGORIES, formatPrice } from '../format.js'
import { useAction, useApi, useTitle } from '../hooks.js'
import { useSession } from '../session.jsx'

export default function Product() {
  const { id } = useParams()
  const { data: product, error, loading, reload } = useApi(`/api/products/${encodeURIComponent(id)}`)
  const { user, refreshCart } = useSession()
  const navigate = useNavigate()
  const [added, setAdded] = useState(0)
  useTitle(product?.name ?? 'Produit')

  const add = useAction(async (quantity) => {
    setAdded(0)
    await api('/api/cart/items', { method: 'POST', body: { productId: product.id, quantity } })
    setAdded(quantity)
    await refreshCart()
  })

  if (loading) return <div className="wrap page"><Loading label="Chargement du produit" /></div>
  if (error) return <div className="wrap page"><ErrorState error={error} onRetry={error.status === 404 ? undefined : reload} /></div>

  const submit = (e) => {
    e.preventDefault()
    if (!user) navigate('/connexion', { state: { from: `/produits/${product.id}` } })
    else add.run(Number(new FormData(e.currentTarget).get('quantite')))
  }

  return (
    <div className="wrap page">
      <p><Link to="/produits">Retour au catalogue</Link></p>
      <article className="product">
        <ProductImage product={product} large />
        <div>
          <p className="muted">{CATEGORIES[product.category]}</p>
          <h1>{product.name}</h1>
          <p className="price">{formatPrice(product.price)}</p>
          <p className="lead">{product.description}</p>
          <p><Stock value={product.stock} /></p>
          {product.stock > 0 && (
            <form className="add-form" onSubmit={submit}>
              <Field label="Quantité" name="quantite" type="number" min="1" max={Math.min(20, product.stock)} defaultValue="1" required />
              <button className="button" disabled={add.pending}>{user ? 'Ajouter au panier' : 'Se connecter pour commander'}</button>
            </form>
          )}
          {add.error && <Notice kind="error">{add.error.message}</Notice>}
          {added > 0 && <Notice>{added > 1 ? `${added} exemplaires ajoutés` : 'Article ajouté'} au panier. <Link to="/panier">Voir le panier</Link></Notice>}
        </div>
      </article>
    </div>
  )
}
