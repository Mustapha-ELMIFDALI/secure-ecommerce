import { Link } from 'react-router'
import { api } from '../api.js'
import { Empty, ErrorState, Loading, Notice } from '../components/ui.jsx'
import { formatPrice } from '../format.js'
import { useAction, useApi, useTitle } from '../hooks.js'
import { useSession } from '../session.jsx'

export default function Cart() {
  useTitle('Panier')
  const { data: cart, error, loading, reload } = useApi('/api/cart')
  const { refreshCart } = useSession()
  const change = useAction(async (id, quantity) => {
    if (quantity === 0) await api(`/api/cart/items/${id}`, { method: 'DELETE' })
    else await api(`/api/cart/items/${id}`, { method: 'PUT', body: { quantity } })
    reload()
    await refreshCart()
  })

  return (
    <div className="wrap page">
      <h1>Votre panier</h1>
      {loading && <Loading label="Chargement du panier" />}
      {error && <ErrorState error={error} onRetry={reload} />}
      {change.error && <Notice kind="error">{change.error.message}</Notice>}
      {cart && cart.items.length === 0 && (
        <Empty title="Votre panier est vide"><Link className="button" to="/produits">Voir le catalogue</Link></Empty>
      )}
      {cart && cart.items.length > 0 && (
        <div className="cart">
          <ul className="lines">
            {cart.items.map((item) => (
              <li key={item.id}>
                {item.imageUrl && <img src={item.imageUrl} alt="" width="72" height="72" />}
                <div className="line-name">
                  <Link to={`/produits/${item.productId}`}>{item.productName}</Link>
                  <span className="muted">{formatPrice(item.unitPrice)} l'unité</span>
                </div>
                <div className="stepper" role="group" aria-label={`Quantité de ${item.productName}`}>
                  <button type="button" aria-label="Retirer un exemplaire" disabled={change.pending || item.quantity === 1} onClick={() => change.run(item.id, item.quantity - 1)}>−</button>
                  <span aria-live="polite">{item.quantity}</span>
                  <button type="button" aria-label="Ajouter un exemplaire" disabled={change.pending || item.quantity >= Math.min(20, item.availableStock)} onClick={() => change.run(item.id, item.quantity + 1)}>+</button>
                </div>
                <strong className="line-total">{formatPrice(item.lineTotal)}</strong>
                <button type="button" className="link" disabled={change.pending} aria-label={`Supprimer ${item.productName}`} onClick={() => change.run(item.id, 0)}>Supprimer</button>
              </li>
            ))}
          </ul>
          <aside className="summary">
            <p className="summary-total"><span>Total indicatif</span><strong>{formatPrice(cart.total)}</strong></p>
            <p className="muted">Le prix et le stock sont vérifiés à nouveau au moment de la commande.</p>
            <Link className="button" to="/commande">Passer la commande</Link>
          </aside>
        </div>
      )}
    </div>
  )
}
