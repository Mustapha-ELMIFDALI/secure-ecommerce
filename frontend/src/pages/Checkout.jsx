import { Link, useNavigate } from 'react-router'
import { api } from '../api.js'
import { CartTotals } from '../components/CartPanel.jsx'
import { Empty, ErrorState, Field, Loading, Notice } from '../components/ui.jsx'
import { formatPrice } from '../format.js'
import { useAction, useTitle } from '../hooks.js'
import { useSession } from '../session.jsx'
import { useShop } from '../shop.jsx'

export function Steps({ current }) {
  return (
    <ol className="steps" aria-label="Étapes de la commande">
      {['Panier', 'Livraison', 'Confirmation'].map((label, i) => (
        <li key={label} className={i < current ? 'done' : undefined} aria-current={i === current ? 'step' : undefined}><span aria-hidden="true">{i + 1}</span>{label}</li>
      ))}
    </ol>
  )
}

export default function Checkout() {
  useTitle('Commande')
  const { cart, cartLoading, cartError, reloadCart, catalogue } = useShop()
  const { user } = useSession()
  const navigate = useNavigate()
  const order = useAction(async (form) => {
    const created = await api('/api/orders', { method: 'POST', body: Object.fromEntries(form) })
    navigate(`/commandes/${created.id}/confirmation`, { replace: true })
    catalogue.reload()
    await reloadCart()
  })
  const errors = order.error?.errors ?? {}

  return (
    <>
      <header className="page-head"><h1>Finaliser la commande</h1><Steps current={1} /></header>
      {cartLoading && <Loading label="Chargement du panier" />}
      {cartError && <ErrorState error={cartError} onRetry={reloadCart} />}
      {cart?.items.length === 0 && !order.pending && (
        <div className="box"><Empty title="Votre panier est vide" image="/images/panier-vide.webp"><Link className="button" to="/produits">Découvrir les produits</Link></Empty></div>
      )}
      {cart?.items.length > 0 && (
        <div className="split">
          <form className="box" onSubmit={(e) => { e.preventDefault(); order.run(new FormData(e.currentTarget)) }}>
            <h2>Adresse de livraison</h2>
            <Field label="Nom du destinataire" name="recipientName" autoComplete="name" defaultValue={user.name} error={errors.recipientName} minLength={2} maxLength={80} required />
            <Field label="Adresse" name="address" autoComplete="street-address" error={errors.address} hint="Utilisez une adresse fictive." minLength={5} maxLength={200} required />
            <Field label="Ville" name="city" autoComplete="address-level2" error={errors.city} minLength={2} maxLength={80} required />
            <h2>Paiement</h2>
            <Notice kind="info">Le paiement est simulé : aucune carte n'est demandée et rien n'est débité.</Notice>
            {order.error && <Notice kind="error">{order.error.message}</Notice>}
            <button className="button button-wide" disabled={order.pending}>{order.pending ? 'Envoi…' : 'Confirmer la commande'}</button>
          </form>
          <aside className="box summary">
            <h2>Votre commande</h2>
            <ul className="recap">{cart.items.map((item) => <li key={item.id}><span>{item.quantity} × {item.productName}</span><span>{formatPrice(item.lineTotal)}</span></li>)}</ul>
            <CartTotals total={cart.total} />
            <Link className="text-link" to="/panier">Modifier le panier</Link>
          </aside>
        </div>
      )}
    </>
  )
}
