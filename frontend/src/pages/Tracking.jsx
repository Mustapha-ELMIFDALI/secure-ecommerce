import { Link, useSearchParams } from 'react-router'
import { Empty, ErrorState, Loading, Status, Timeline } from '../components/ui.jsx'
import { formatDate, formatPrice } from '../format.js'
import { useApi, useTitle } from '../hooks.js'

export default function Tracking() {
  useTitle('Suivi de commande')
  const [params, setParams] = useSearchParams()
  const { data, error, loading, reload } = useApi('/api/orders')
  const asked = Number(params.get('commande'))
  const order = data?.find((o) => o.id === asked) ?? (asked ? undefined : data?.[0])
  return (
    <>
      <header className="page-head"><h1>Suivi de commande</h1><p className="muted">Où en est votre commande, étape par étape.</p></header>
      {loading && <Loading label="Chargement des commandes" />}
      {error && <ErrorState error={error} onRetry={reload} />}
      {data?.length === 0 && <div className="box"><Empty title="Aucune commande à suivre" image="/images/panier-vide.webp"><Link className="button" to="/produits">Découvrir les produits</Link></Empty></div>}
      {data?.length > 0 && (
        <div className="box">
          <div className="field field-short">
            <label htmlFor="commande">Commande</label>
            <select id="commande" value={order?.id ?? ''} onChange={(e) => setParams({ commande: e.target.value })}>
              {!order && <option value="">Choisir une commande</option>}
              {data.map((o) => <option key={o.id} value={o.id}>Commande {o.id}, {formatDate(o.createdAt)}</option>)}
            </select>
          </div>
          {order
            ? <><p className="tracking-head"><Status value={order.status} /><strong>{formatPrice(order.total)}</strong><Link className="text-link" to={`/commandes/${order.id}`}>Voir le détail</Link></p><Timeline status={order.status} /></>
            : <p>Cette commande ne figure pas dans votre compte.</p>}
        </div>
      )}
    </>
  )
}
