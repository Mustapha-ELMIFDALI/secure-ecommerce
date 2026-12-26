import { ClipboardList, Heart, LayoutDashboard, Settings } from 'lucide-react'
import { Link } from 'react-router'
import { Empty, ErrorState, Loading, SectionHead } from '../components/ui.jsx'
import { formatDate } from '../format.js'
import { useApi, useTitle } from '../hooks.js'
import { useSession } from '../session.jsx'
import { useShop } from '../shop.jsx'
import { OrderList } from './Orders.jsx'

export default function Account() {
  useTitle('Mon compte')
  const { user, isAdmin } = useSession()
  const { favorites } = useShop()
  const orders = useApi('/api/orders')
  const links = [
    ['/commandes', ClipboardList, 'Mes commandes', orders.data ? `${orders.data.length} au total` : 'Historique'],
    ['/favoris', Heart, 'Mes favoris', `${favorites.length} sur cet appareil`],
    ['/parametres', Settings, 'Paramètres', 'Nom et mot de passe'],
    ...(isAdmin ? [['/admin', LayoutDashboard, 'Administration', 'Produits, commandes, comptes']] : []),
  ]
  return (
    <>
      <header className="page-head"><h1>{user.name}</h1><p className="muted">{user.email}, inscrit le {formatDate(user.createdAt)}</p></header>
      <ul className="account-links">
        {links.map(([to, Icon, label, text]) => <li key={to}><Link to={to}><Icon aria-hidden="true" /><span><strong>{label}</strong><span className="muted">{text}</span></span></Link></li>)}
      </ul>
      <section className="box">
        <SectionHead title="Dernières commandes" to="/commandes" />
        {orders.loading && <Loading label="Chargement des commandes" />}
        {orders.error && <ErrorState error={orders.error} onRetry={orders.reload} />}
        {orders.data?.length === 0 && <Empty title="Aucune commande"><Link className="button" to="/produits">Découvrir les produits</Link></Empty>}
        {orders.data?.length > 0 && <OrderList orders={orders.data.slice(0, 3)} />}
      </section>
    </>
  )
}
