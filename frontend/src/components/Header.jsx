import { Bell, ChevronDown, ClipboardList, Heart, LayoutDashboard, LogIn, LogOut, Menu, Search, Settings, ShoppingCart, User, UserPlus } from 'lucide-react'
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router'
import { formatDate, STATUSES } from '../format.js'
import { useApi, useMenu, useStoredList } from '../hooks.js'
import { useSession } from '../session.jsx'
import { useShop } from '../shop.jsx'

export function Logo() {
  return (
    <Link to="/" className="logo">
      <svg viewBox="0 0 44 24" width="40" height="22" aria-hidden="true">
        <circle cx="10" cy="12" r="7.5" fill="none" stroke="currentColor" strokeWidth="5" />
        <path d="M18 12h24M32 12v8M40 12v6" fill="none" stroke="currentColor" strokeWidth="5" />
      </svg>
      Secure E-Commerce
    </Link>
  )
}

function SearchBar() {
  const { products } = useShop()
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const { pathname } = useLocation()
  const current = pathname === '/produits' ? params.get('recherche') ?? '' : ''
  const submit = (e) => {
    e.preventDefault()
    const text = new FormData(e.currentTarget).get('recherche').trim()
    navigate(text ? `/produits?${new URLSearchParams({ recherche: text })}` : '/produits')
  }
  return (
    <form className="search" role="search" key={current} onSubmit={submit}>
      <label className="sr-only" htmlFor="recherche">Rechercher un produit</label>
      <input id="recherche" name="recherche" type="search" maxLength={80} defaultValue={current} list="noms-produits"
        placeholder="Rechercher une clé, un coffre, un cache webcam" autoComplete="off" />
      <datalist id="noms-produits">{products.map((p) => <option key={p.id} value={p.name} />)}</datalist>
      <button aria-label="Rechercher"><Search aria-hidden="true" /></button>
    </form>
  )
}

/** Uniquement des faits connus de l'application : statut des commandes et stock des favoris. */
function Notifications() {
  const { user } = useSession()
  const { products, favorites } = useShop()
  const { open, setOpen, root } = useMenu()
  const orders = useApi(user ? '/api/orders' : null)
  const [read, setRead] = useStoredList('lus', user?.id ?? 'visiteur')

  const items = [
    ...(orders.data ?? []).slice(0, 5).map((o) => ({
      id: `c${o.id}:${o.status}`, to: `/suivi?commande=${o.id}`, title: `Commande ${o.id} : ${STATUSES[o.status].toLowerCase()}`, text: `Passée le ${formatDate(o.createdAt)}`,
    })),
    ...products.filter((p) => favorites.includes(p.id) && p.stock <= 10).map((p) => ({
      id: `p${p.id}:${p.stock === 0 ? 'epuise' : 'bas'}`, to: `/produits/${p.id}`, title: p.name, text: p.stock === 0 ? 'Favori épuisé pour le moment' : `Favori : plus que ${p.stock} en stock`,
    })),
  ]
  const unread = items.filter((item) => !read.includes(item.id))
  const markRead = (ids) => setRead([...new Set([...ids, ...read])])

  return (
    <div className="menu" ref={root}>
      <button type="button" className="header-action" aria-expanded={open} aria-haspopup="true"
        aria-label={`Notifications${unread.length ? `, ${unread.length} non lues` : ''}`}
        onClick={() => { setOpen(!open); if (!open && user) orders.reload() }}>
        <Bell aria-hidden="true" />{unread.length > 0 && <span className="count" aria-hidden="true">{unread.length}</span>}
      </button>
      {open && (
        <div className="menu-panel menu-wide">
          <div className="menu-head"><h2>Notifications</h2>
            {unread.length > 0 && <button type="button" className="link" onClick={() => markRead(unread.map((i) => i.id))}>Tout marquer comme lu</button>}
          </div>
          {items.length === 0 && (
            <p className="muted menu-empty">{user ? 'Rien de nouveau. Vos commandes et le stock de vos favoris apparaîtront ici.' : 'Connectez-vous pour suivre vos commandes ici.'}</p>
          )}
          <ul>
            {items.map((item) => (
              <li key={item.id}>
                <Link to={item.to} className={read.includes(item.id) ? undefined : 'unread'} onClick={() => { markRead([item.id]); setOpen(false) }}>
                  <strong>{item.title}</strong><span className="muted">{item.text}</span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  )
}

const initials = (name) => name.split(/\s+/).slice(0, 2).map((word) => word[0]).join('').toUpperCase()

function Profile() {
  const { user, isAdmin, logout } = useSession()
  const { open, setOpen, root } = useMenu()
  const navigate = useNavigate()
  const links = user
    ? [['/compte', User, 'Mon compte'], ['/commandes', ClipboardList, 'Mes commandes'], ['/parametres', Settings, 'Paramètres'],
        ...(isAdmin ? [['/admin', LayoutDashboard, 'Administration']] : [])]
    : [['/connexion', LogIn, 'Se connecter'], ['/inscription', UserPlus, 'Créer un compte']]
  return (
    <div className="menu profile" ref={root}>
      <button type="button" className="profile-button" aria-expanded={open} aria-haspopup="true" onClick={() => setOpen(!open)}>
        <span className="avatar" aria-hidden="true">{user ? initials(user.name) : <User />}</span>
        <span className="profile-text"><strong>{user ? user.name : 'Bonjour'}</strong><span>{user ? 'Mon compte' : 'Se connecter'}</span></span>
        <ChevronDown aria-hidden="true" />
      </button>
      {open && (
        <div className="menu-panel">
          {user && <p className="menu-user"><strong>{user.name}</strong><span className="muted">{user.email}</span></p>}
          <ul>
            {links.map(([to, Icon, label]) => <li key={to}><Link to={to} onClick={() => setOpen(false)}><Icon aria-hidden="true" />{label}</Link></li>)}
            {user && <li><button type="button" onClick={async () => { setOpen(false); await logout(); navigate('/') }}><LogOut aria-hidden="true" />Se déconnecter</button></li>}
          </ul>
        </div>
      )}
    </div>
  )
}

export default function Header({ panelAllowed }) {
  const { user } = useSession()
  const { favorites, cartCount, wide, cartVisible, setCartVisible, setDrawer } = useShop()
  const navigate = useNavigate()
  const openCart = () => {
    if (!wide) setDrawer('panier')
    else if (panelAllowed) setCartVisible(!cartVisible)
    else navigate('/panier')
  }
  return (
    <header className="site-header">
      <div className="site-header-row">
        <button type="button" className="header-action menu-toggle" aria-label="Ouvrir le menu" onClick={() => setDrawer('menu')}><Menu aria-hidden="true" /></button>
        <Logo />
        <SearchBar />
        <div className="header-actions">
          <Notifications key={user?.id ?? 'visiteur'} />
          <Link className="header-action from-tablet" to="/favoris" aria-label={`Mes favoris, ${favorites.length}`}>
            <Heart aria-hidden="true" />{favorites.length > 0 && <span className="count" aria-hidden="true">{favorites.length}</span>}
          </Link>
          <button type="button" className="header-action from-tablet" aria-expanded={wide && panelAllowed ? cartVisible : undefined}
            aria-label={`Panier, ${cartCount} article${cartCount > 1 ? 's' : ''}`} onClick={openCart}>
            <ShoppingCart aria-hidden="true" />{cartCount > 0 && <span className="count" aria-hidden="true">{cartCount}</span>}
          </button>
          <Profile />
        </div>
      </div>
    </header>
  )
}
