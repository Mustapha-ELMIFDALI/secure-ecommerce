import { CircleCheck } from 'lucide-react'
import { Link, useParams } from 'react-router'
import { CartTotals } from '../components/CartPanel.jsx'
import { ErrorState, Loading, Status, Timeline } from '../components/ui.jsx'
import { formatDate, formatPrice } from '../format.js'
import { useApi, useTitle } from '../hooks.js'
import { useShop } from '../shop.jsx'
import { Steps } from './Checkout.jsx'

function Summary({ order }) {
  const { products } = useShop()
  return (
    <div className="split">
      <section className="box">
        <h2>Articles</h2>
        <ul className="lines">
          {order.items.map((item, i) => {
            const image = products.find((p) => p.name === item.productName)?.imageUrl
            return (
              <li key={i}>
                {image ? <img src={image} alt="" width="72" height="72" /> : <span className="line-blank" />}
                <div className="line-body"><strong>{item.productName}</strong><span className="muted">{item.quantity} × {formatPrice(item.unitPrice)}</span></div>
                <strong className="line-end">{formatPrice(item.lineTotal)}</strong>
              </li>
            )
          })}
        </ul>
        <CartTotals total={order.total} />
      </section>
      <aside className="box summary"><h2>Livraison</h2><address>{order.recipientName}<br />{order.address}<br />{order.city}</address><h2>Suivi</h2><Timeline status={order.status} /></aside>
    </div>
  )
}

export default function OrderDetail({ confirmation }) {
  const { id } = useParams()
  useTitle(confirmation ? 'Commande confirmée' : `Commande ${id}`)
  const { data: order, error, loading, reload } = useApi(`/api/orders/${encodeURIComponent(id)}`)
  return (
    <>
      {!confirmation && <p><Link className="text-link" to="/commandes">Toutes mes commandes</Link></p>}
      {loading && <Loading label="Chargement de la commande" />}
      {error && <ErrorState error={error} onRetry={error.status === 404 ? undefined : reload} />}
      {order && confirmation && (
        <header className="box confirmation">
          <CircleCheck aria-hidden="true" />
          <h1>Votre commande est enregistrée</h1>
          <p className="muted">Commande {order.id}, passée le {formatDate(order.createdAt)}. Le paiement est simulé : rien n'a été débité.</p>
          <Steps current={2} />
          <div className="button-row"><Link className="button" to={`/suivi?commande=${order.id}`}>Suivre la commande</Link><Link className="button button-quiet" to="/produits">Continuer mes achats</Link></div>
        </header>
      )}
      {order && !confirmation && (
        <header className="page-head"><h1>Commande {order.id}</h1><p><Status value={order.status} /> <span className="muted">Passée le {formatDate(order.createdAt)}</span></p></header>
      )}
      {order && <Summary order={order} />}
    </>
  )
}
