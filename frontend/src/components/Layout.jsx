import { Link, NavLink, Outlet, useNavigate } from 'react-router'
import { useSession } from '../session.jsx'

function Logo() {
  return (
    <Link to="/" className="logo">
      <svg viewBox="0 0 44 24" width="44" height="24" aria-hidden="true">
        <circle cx="10" cy="12" r="7.5" fill="none" stroke="currentColor" strokeWidth="5" />
        <path d="M18 12h24M32 12v8M40 12v6" fill="none" stroke="currentColor" strokeWidth="5" />
      </svg>
      Secure E-Commerce
    </Link>
  )
}

export default function Layout() {
  const { user, isAdmin, cartCount, logout } = useSession()
  const navigate = useNavigate()
  const leave = async () => { await logout(); navigate('/') }

  return (
    <>
      <a className="skip" href="#contenu">Aller au contenu</a>
      <header className="site-header">
        <div className="wrap site-header-row">
          <Logo />
          <nav aria-label="Navigation principale">
            <NavLink to="/produits">Catalogue</NavLink>
            <NavLink to="/panier">Panier{cartCount > 0 && <span className="count" aria-label={`${cartCount} articles`}>{cartCount}</span>}</NavLink>
            {isAdmin && <NavLink to="/admin">Administration</NavLink>}
            {user ? (
              <>
                <NavLink to="/compte">Mon compte</NavLink>
                <button type="button" className="link" onClick={leave}>Se déconnecter</button>
              </>
            ) : (
              <>
                <NavLink to="/connexion">Se connecter</NavLink>
                <NavLink to="/inscription">Créer un compte</NavLink>
              </>
            )}
          </nav>
        </div>
      </header>
      <main id="contenu"><Outlet /></main>
      <footer className="site-footer">
        <div className="wrap">
          <p>Boutique fictive : aucun paiement réel, aucune livraison.</p>
          <p>Projet de module Sécurité des applications, ENSET Mohammedia.</p>
        </div>
      </footer>
    </>
  )
}
