import { Link } from 'react-router'
import { Empty, ErrorState, Loading, Status } from '../components/ui.jsx'
import { formatDate, formatPrice } from '../format.js'
import { useApi, useTitle } from '../hooks.js'

export function OrderList({ orders }) {
  return (
    <ul className="order-list">
      {orders.map((o) => (
        <li key={o.id}>
          <div><Link to={`/commandes/${o.id}`}>Commande {o.id}</Link><span className="muted">{formatDate(o.createdAt)}</span></div>
          <Status value={o.status} />
          <strong>{formatPrice(o.total)}</strong>
          <Link className="button button-quiet" to={`/suivi?commande=${o.id}`} aria-label={`Suivre la commande ${o.id}`}>Suivre</Link>
        </li>
      ))}
    </ul>
  )
}

export default function Orders() {
  useTitle('Mes commandes')
  const { data, error, loading, reload } = useApi('/api/orders')
  return (
    <>
      <header className="page-head"><h1>Mes commandes</h1><p className="muted">Vos 100 dernières commandes, de la plus récente à la plus ancienne.</p></header>
      {loading && <Loading label="Chargement des commandes" />}
      {error && <ErrorState error={error} onRetry={reload} />}
      {data?.length === 0 && <div className="box"><Empty title="Aucune commande pour le moment" image="/images/panier-vide.webp"><Link className="button" to="/produits">Découvrir les produits</Link></Empty></div>}
      {data?.length > 0 && <div className="box"><OrderList orders={data} /></div>}
    </>
  )
}
