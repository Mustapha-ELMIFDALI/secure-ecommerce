import { CreditCard, Lock, ReceiptText, Trash2, Truck, X } from 'lucide-react'
import { Link } from 'react-router'
import { CATEGORIES, formatPrice } from '../format.js'
import { complements } from '../offers.js'
import { useSession } from '../session.jsx'
import { useShop } from '../shop.jsx'
import { AddButton, Empty, ErrorState, Loading, Stepper } from './ui.jsx'

const PROMISES = [
  [Truck, 'Livraison offerte', 'Aucun frais ajouté au total'],
  [CreditCard, 'Paiement simulé', 'Aucune carte bancaire demandée'],
  [ReceiptText, 'Prix vérifié', 'Recalculé par le serveur à la commande'],
  [Lock, 'Compte protégé', 'Mot de passe haché, sessions révocables'],
]

export function CartLines({ cart }) {
  const { busy, setQuantity } = useShop()
  return (
    <ul className="lines">
      {cart.items.map((item) => (
        <li key={item.id}>
          {item.imageUrl ? <img src={item.imageUrl} alt="" width="72" height="72" /> : <span className="line-blank" />}
          <div className="line-body">
            <Link to={`/produits/${item.productId}`}>{item.productName}</Link>
            <span className="muted">{formatPrice(item.unitPrice)} l'unité</span>
            {item.quantity > item.availableStock && <span className="stock stock-out">Il en reste {item.availableStock}</span>}
          </div>
          <button type="button" className="icon-button line-remove" disabled={busy} aria-label={`Supprimer ${item.productName}`} onClick={() => setQuantity(item, 0)}><Trash2 aria-hidden="true" /></button>
          <div className="line-foot">
            <Stepper name={item.productName} value={item.quantity} max={Math.min(20, item.availableStock)} disabled={busy} onChange={(q) => setQuantity(item, q)} />
            <strong>{formatPrice(item.lineTotal)}</strong>
          </div>
        </li>
      ))}
    </ul>
  )
}

export function CartTotals({ total }) {
  return (
    <dl className="totals">
      <div><dt>Sous-total</dt><dd>{formatPrice(total)}</dd></div>
      <div><dt>Livraison</dt><dd>Offerte</dd></div>
      <div className="totals-main"><dt>Total</dt><dd>{formatPrice(total)}</dd></div>
    </dl>
  )
}

export function Promises() {
  return (
    <ul className="promises">
      {PROMISES.map(([Icon, title, text]) => (
        <li key={title}><span className="promise-icon"><Icon aria-hidden="true" /></span><div><strong>{title}</strong><span className="muted">{text}</span></div></li>
      ))}
    </ul>
  )
}

export default function CartPanel({ onClose }) {
  const { user } = useSession()
  const { cart, cartCount, cartError, cartLoading, reloadCart, products } = useShop()
  const suggestions = complements(products, cart?.items.map((i) => i.productId) ?? [])
  return (
    <>
      <section className="side-card" aria-labelledby="titre-panier">
        <div className="side-head">
          <h2 id="titre-panier">Mon panier{cartCount > 0 && ` (${cartCount})`}</h2>
          <button type="button" className="icon-button" aria-label="Fermer le panier" onClick={onClose}><X aria-hidden="true" /></button>
        </div>
        {cartLoading && <Loading label="Chargement du panier" />}
        {cartError && <ErrorState error={cartError} onRetry={reloadCart} />}
        {(!user || cart?.items.length === 0) && (
          <Empty title="Votre panier est vide" image="/images/panier-vide.webp">
            {user
              ? <p className="muted">Ajoutez un produit pour commencer.</p>
              : <><p className="muted">Connectez-vous pour y ranger vos produits.</p><Link className="button button-quiet" to="/connexion">Se connecter</Link></>}
          </Empty>
        )}
        {cart?.items.length > 0 && (
          <>
            <CartLines cart={cart} />
            <CartTotals total={cart.total} />
            <Link className="button button-wide" to="/commande">Passer la commande</Link>
            <Link className="text-link side-link" to="/panier">Voir le panier en détail</Link>
          </>
        )}
      </section>
      {suggestions.length > 0 && (
        <section className="side-card" aria-labelledby="titre-complements">
          <h2 id="titre-complements">{cart?.items.length > 0 ? 'Pour compléter' : 'Pour commencer'}</h2>
          <ul className="mini-products">
            {suggestions.map((p) => (
              <li key={p.id}>
                {p.imageUrl ? <img src={p.imageUrl} alt="" width="64" height="64" loading="lazy" /> : <span className="line-blank" />}
                <div><Link to={`/produits/${p.id}`}>{p.name}</Link><span className="muted">{CATEGORIES[p.category]}</span><strong>{formatPrice(p.price)}</strong></div>
                <AddButton product={p} />
              </li>
            ))}
          </ul>
        </section>
      )}
      <section className="side-card" aria-labelledby="titre-confiance"><h2 id="titre-confiance">Acheter en confiance</h2><Promises /></section>
    </>
  )
}
