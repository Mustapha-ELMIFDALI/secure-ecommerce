import { Link } from 'react-router'
import { CartLines, CartTotals, Promises } from '../components/CartPanel.jsx'
import { Empty, ErrorState, Loading, ProductGrid, SectionHead } from '../components/ui.jsx'
import { useTitle } from '../hooks.js'
import { complements } from '../offers.js'
import { useSession } from '../session.jsx'
import { useShop } from '../shop.jsx'

export default function Cart() {
  useTitle('Panier')
  const { user } = useSession()
  const { cart, cartLoading, cartError, reloadCart, products } = useShop()
  const suggestions = complements(products, cart?.items.map((i) => i.productId) ?? [], 4)
  return (
    <>
      <header className="page-head"><h1>Votre panier</h1></header>
      {cartLoading && <Loading label="Chargement du panier" />}
      {cartError && <ErrorState error={cartError} onRetry={reloadCart} />}
      {(!user || cart?.items.length === 0) && (
        <div className="box">
          <Empty title="Votre panier est vide" image="/images/panier-vide.webp">
            <p className="muted">{user ? 'Parcourez les produits et ajoutez ceux qui vous servent.' : 'Connectez-vous pour retrouver ou remplir votre panier.'}</p>
            <div className="button-row"><Link className="button" to="/produits">Découvrir les produits</Link>{!user && <Link className="button button-quiet" to="/connexion" state={{ from: '/panier' }}>Se connecter</Link>}</div>
          </Empty>
        </div>
      )}
      {cart?.items.length > 0 && (
        <div className="split">
          <section className="box cart-lines" aria-label="Articles"><CartLines cart={cart} /></section>
          <aside className="box summary">
            <h2>Récapitulatif</h2>
            <CartTotals total={cart.total} />
            <Link className="button button-wide" to="/commande">Passer la commande</Link>
            <p className="hint">Le prix et le stock sont vérifiés à nouveau au moment de la commande.</p>
            <Promises />
          </aside>
        </div>
      )}
      {suggestions.length > 0 && <section className="section"><SectionHead title={cart?.items.length > 0 ? 'Pour compléter' : 'Pour commencer'} /><ProductGrid products={suggestions} /></section>}
    </>
  )
}
