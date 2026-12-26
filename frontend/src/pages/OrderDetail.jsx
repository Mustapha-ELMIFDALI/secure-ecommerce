import { Link, useLocation, useParams } from 'react-router'
import { ErrorState, Loading, Notice, Status } from '../components/ui.jsx'
import { formatDate, formatPrice } from '../format.js'
import { useApi, useTitle } from '../hooks.js'

export default function OrderDetail() {
  const { id } = useParams()
  const { state } = useLocation()
  useTitle(`Commande ${id}`)
  const { data: order, error, loading, reload } = useApi(`/api/orders/${encodeURIComponent(id)}`)
  return (
    <div className="wrap page narrow">
      <p><Link to="/compte">Toutes mes commandes</Link></p>
      {loading && <Loading label="Chargement de la commande" />}
      {error && <ErrorState error={error} onRetry={error.status === 404 ? undefined : reload} />}
      {order && (
        <>
          <h1>Commande {order.id}</h1>
          {state?.justCreated && <Notice>Commande enregistrée. Le paiement est simulé : rien n'a été débité.</Notice>}
          <p><Status value={order.status} /> <span className="muted">Passée le {formatDate(order.createdAt)}</span></p>
          <ul className="recap">
            {order.items.map((item, i) => <li key={i}><span>{item.quantity} × {item.productName}</span><span>{formatPrice(item.lineTotal)}</span></li>)}
            <li className="recap-total"><span>Total</span><span>{formatPrice(order.total)}</span></li>
          </ul>
          <h2>Livraison</h2>
          <address>{order.recipientName}<br />{order.address}<br />{order.city}</address>
        </>
      )}
    </div>
  )
}
