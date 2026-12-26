import { useEffect, useState } from 'react'
import { ShoppingCart } from 'lucide-react'
import { Link, useParams } from 'react-router'
import { CartTotals, Promises } from '../components/CartPanel.jsx'
import { ErrorState, FavoriteButton, Loading, ProductGrid, ProductImage, SectionHead, Stepper, Stock } from '../components/ui.jsx'
import { CATEGORIES, formatPrice } from '../format.js'
import { useApi, useTitle } from '../hooks.js'
import { useSession } from '../session.jsx'
import { useShop } from '../shop.jsx'
import NotFound from './NotFound.jsx'

function Purchase({ product }) {
  const { user } = useSession()
  const { addToCart, busy } = useShop()
  const [quantity, setQuantity] = useState(1)
  return (
    <>
      <div className="buy-row">
        <Stepper name={product.name} value={quantity} max={Math.min(20, product.stock)} onChange={setQuantity} />
        <button type="button" className="button" disabled={busy} onClick={() => addToCart(product, quantity)}><ShoppingCart aria-hidden="true" />Ajouter au panier</button>
      </div>
      <CartTotals total={product.price * quantity} />
      {!user && <p className="hint">La connexion est demandée avant l'ajout. Votre choix sera conservé.</p>}
    </>
  )
}

export default function Product() {
  const { id } = useParams()
  const { data: product, error, loading, reload } = useApi(`/api/products/${encodeURIComponent(id)}`)
  const { products, markSeen } = useShop()
  useTitle(product?.name ?? 'Produit')
  const known = product?.id
  useEffect(() => { if (known) markSeen(known) }, [known, markSeen])

  if (loading) return <Loading label="Chargement du produit" />
  if (error) return error.status === 404 || error.status === 400 ? <NotFound /> : <ErrorState error={error} onRetry={reload} />

  const slug = product.category.toLowerCase()
  const related = products.filter((p) => p.category === product.category && p.id !== product.id).slice(0, 4)
  return (
    <>
      <nav className="breadcrumb" aria-label="Fil d'Ariane">
        <ol><li><Link to="/produits">Produits</Link></li><li><Link to={`/categories/${slug}`}>{CATEGORIES[product.category]}</Link></li><li aria-current="page">{product.name}</li></ol>
      </nav>
      <article className="box product">
        <ProductImage product={product} large />
        <div className="product-info">
          <h1>{product.name}</h1>
          <p className="muted">{CATEGORIES[product.category]}</p>
          <p className="price">{formatPrice(product.price)}</p>
          <Stock value={product.stock} />
          <p className="lead">{product.description}</p>
          {product.stock > 0 ? <Purchase key={product.id} product={product} /> : <p>Ce produit reviendra. Ajoutez-le à vos favoris pour voir quand le stock est rétabli.</p>}
          <FavoriteButton product={product} withLabel />
        </div>
      </article>
      <section className="box"><h2>Acheter en confiance</h2><Promises /></section>
      {related.length > 0 && <section className="section"><SectionHead title="Dans la même famille" to={`/categories/${slug}`} /><ProductGrid products={related} /></section>}
    </>
  )
}
