import { Link, useNavigate } from 'react-router'
import { api } from '../api.js'
import { Empty, ErrorState, Field, Loading, Notice } from '../components/ui.jsx'
import { formatPrice } from '../format.js'
import { useAction, useApi, useTitle } from '../hooks.js'
import { useSession } from '../session.jsx'

export default function Checkout() {
  useTitle('Commande')
  const { data: cart, error, loading, reload } = useApi('/api/cart')
  const { user, refreshCart } = useSession()
  const navigate = useNavigate()
  const order = useAction(async (form) => {
    const created = await api('/api/orders', { method: 'POST', body: Object.fromEntries(form) })
    await refreshCart()
    navigate(`/commandes/${created.id}`, { state: { justCreated: true } })
  })
  const errors = order.error?.errors ?? {}

  return (
    <div className="wrap page narrow">
      <h1>Commande de démonstration</h1>
      {loading && <Loading label="Chargement du panier" />}
      {error && <ErrorState error={error} onRetry={reload} />}
      {cart && cart.items.length === 0 && <Empty title="Votre panier est vide"><Link className="button" to="/produits">Voir le catalogue</Link></Empty>}
      {cart && cart.items.length > 0 && (
        <>
          <ul className="recap">
            {cart.items.map((item) => <li key={item.id}><span>{item.quantity} × {item.productName}</span><span>{formatPrice(item.lineTotal)}</span></li>)}
            <li className="recap-total"><span>Total</span><span>{formatPrice(cart.total)}</span></li>
          </ul>
          <Notice kind="info">Paiement simulé : aucune carte n'est demandée. Utilisez une adresse fictive.</Notice>
          <form onSubmit={(e) => { e.preventDefault(); order.run(new FormData(e.currentTarget)) }}>
            <Field label="Nom du destinataire" name="recipientName" defaultValue={user.name} error={errors.recipientName} minLength={2} maxLength={80} required />
            <Field label="Adresse" name="address" error={errors.address} minLength={5} maxLength={200} required />
            <Field label="Ville" name="city" error={errors.city} minLength={2} maxLength={80} required />
            {order.error && <Notice kind="error">{order.error.message}</Notice>}
            <button className="button" disabled={order.pending}>{order.pending ? 'Envoi…' : 'Confirmer la commande'}</button>
          </form>
        </>
      )}
    </div>
  )
}
