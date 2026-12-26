import { useEffect } from 'react'
import { CircleAlert, CircleCheck, Heart, House, LayoutGrid, ShoppingCart, User, X } from 'lucide-react'
import { NavLink, Outlet, useLocation, useNavigationType } from 'react-router'
import { useShop } from '../shop.jsx'
import CartPanel from './CartPanel.jsx'
import Footer, { TrustBanner } from './Footer.jsx'
import Header from './Header.jsx'
import Sidebar from './Sidebar.jsx'
import { Drawer } from './ui.jsx'

// Pages où le volet du panier répéterait le contenu ou gênerait la saisie.
const WITHOUT_PANEL = /^\/(panier|commande|connexion|inscription|admin)(\/|$)/

function Toast() {
  const { toast, closeToast } = useShop()
  const Icon = toast?.kind === 'error' ? CircleAlert : CircleCheck
  return (
    <div className="toast-zone" role="status" aria-live="polite">
      {toast && (
        <div className={`toast toast-${toast.kind}`} key={toast.text}>
          <Icon aria-hidden="true" /><p>{toast.text}</p>
          <button type="button" className="icon-button" aria-label="Fermer le message" onClick={closeToast}><X aria-hidden="true" /></button>
        </div>
      )}
    </div>
  )
}

function BottomNav() {
  const { cartCount, favorites, setDrawer } = useShop()
  return (
    <nav className="bottom-nav" aria-label="Navigation mobile">
      <NavLink to="/" end><House aria-hidden="true" />Accueil</NavLink>
      <NavLink to="/categories"><LayoutGrid aria-hidden="true" />Catégories</NavLink>
      <button type="button" onClick={() => setDrawer('panier')} aria-label={`Panier, ${cartCount} article${cartCount > 1 ? 's' : ''}`}>
        <ShoppingCart aria-hidden="true" />{cartCount > 0 && <span className="count" aria-hidden="true">{cartCount}</span>}Panier
      </button>
      <NavLink to="/favoris"><Heart aria-hidden="true" />{favorites.length > 0 && <span className="count" aria-hidden="true">{favorites.length}</span>}Favoris</NavLink>
      <NavLink to="/compte"><User aria-hidden="true" />Compte</NavLink>
    </nav>
  )
}

export default function Layout() {
  const { wide, cartVisible, setCartVisible, drawer, setDrawer } = useShop()
  const { pathname, hash } = useLocation()
  const navigation = useNavigationType()
  const panelAllowed = !WITHOUT_PANEL.test(pathname)
  const showPanel = wide && panelAllowed && cartVisible

  useEffect(() => {
    if (hash) document.getElementById(hash.slice(1))?.scrollIntoView()
    else if (navigation !== 'POP') window.scrollTo(0, 0)
  }, [pathname, hash, navigation])

  return (
    <>
      <a className="skip" href="#contenu">Aller au contenu</a>
      <Header panelAllowed={panelAllowed} />
      <div className={`shell ${showPanel ? 'with-cart' : ''}`}>
        <aside className="shell-side" aria-label="Menu"><Sidebar /></aside>
        <main id="contenu" tabIndex={-1}><Outlet /></main>
        {showPanel && <aside className="shell-cart" aria-label="Panier"><CartPanel onClose={() => setCartVisible(false)} /></aside>}
      </div>
      {pathname === '/' && <div className="full-width"><TrustBanner /></div>}
      <Footer />
      <BottomNav />
      <Drawer open={drawer === 'menu'} onClose={() => setDrawer(null)} side="left" label="Menu">
        <button type="button" className="icon-button drawer-close" aria-label="Fermer le menu" onClick={() => setDrawer(null)}><X aria-hidden="true" /></button>
        <Sidebar />
      </Drawer>
      <Drawer open={drawer === 'panier'} onClose={() => setDrawer(null)} side="right" label="Panier"><CartPanel onClose={() => setDrawer(null)} /></Drawer>
      <Toast />
    </>
  )
}
