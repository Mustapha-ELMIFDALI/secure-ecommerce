import { useEffect, useRef, useState } from 'react'
import { Check, CircleAlert, CircleCheck, Eye, EyeOff, Heart, Info, Minus, Package, PackageCheck, Plus, ShoppingCart, Truck } from 'lucide-react'
import { Link } from 'react-router'
import { CATEGORIES, formatPrice, STATUSES } from '../format.js'
import { useShop } from '../shop.jsx'

export function Loading({ label = 'Chargement' }) {
  return <p className="state" role="status"><span className="spinner" aria-hidden="true" />{label}…</p>
}

/** Emplacements grisés à la taille des cartes : la page ne saute pas quand les produits arrivent. */
export function CardSkeletons({ count = 4 }) {
  return (
    <div role="status">
      <span className="sr-only">Chargement des produits…</span>
      <div className="grid" aria-hidden="true">
        {Array.from({ length: count }, (_, i) => <div key={i} className="skeleton-card"><span /><i /><i /></div>)}
      </div>
    </div>
  )
}

export function ErrorState({ error, onRetry }) {
  return (
    <div className="state state-error" role="alert">
      <CircleAlert aria-hidden="true" />
      <p>{error.message}</p>
      {onRetry && <button type="button" className="button button-quiet" onClick={onRetry}>Réessayer</button>}
    </div>
  )
}

export function Empty({ title, image, heading: Heading = 'h2', children }) {
  return (
    <div className="empty">
      {image && <img src={image} alt="" width="240" height="240" />}
      <Heading>{title}</Heading>
      {children}
    </div>
  )
}

const NOTICE_ICONS = { success: CircleCheck, error: CircleAlert, info: Info }

export function Notice({ kind = 'success', children }) {
  const Icon = NOTICE_ICONS[kind]
  return <div className={`notice notice-${kind}`} role={kind === 'error' ? 'alert' : 'status'}><Icon aria-hidden="true" /><p>{children}</p></div>
}

export function Field({ label, name, error, hint, after, as: Control = 'input', children, ...props }) {
  const described = [hint && `${name}-hint`, error && `${name}-error`].filter(Boolean).join(' ')
  return (
    <div className="field">
      <label htmlFor={name}>{label}</label>
      <div className="field-control">
        <Control id={name} name={name} aria-invalid={error ? true : undefined} aria-describedby={described || undefined} {...props}>
          {children}
        </Control>
        {after}
      </div>
      {hint && <p className="hint" id={`${name}-hint`}>{hint}</p>}
      {error && <p className="field-error" id={`${name}-error`}>{label} : {error}</p>}
    </div>
  )
}

export function PasswordField(props) {
  const [visible, setVisible] = useState(false)
  const Icon = visible ? EyeOff : Eye
  return (
    <Field {...props} type={visible ? 'text' : 'password'} maxLength={64} required after={(
      <button type="button" className="icon-button" aria-pressed={visible} aria-label={visible ? 'Masquer la saisie' : 'Afficher la saisie'} onClick={() => setVisible(!visible)}>
        <Icon aria-hidden="true" />
      </button>
    )} />
  )
}

export function ProductImage({ product, large }) {
  return (
    <div className={`tile tile-${product.category.toLowerCase()}`}>
      {product.imageUrl
        ? <img src={product.imageUrl} alt="" width="720" height="720" loading={large ? 'eager' : 'lazy'} />
        : <Package className="tile-icon" aria-hidden="true" />}
    </div>
  )
}

export function Stock({ value }) {
  if (value === 0) return <span className="stock stock-out">Épuisé</span>
  if (value <= 10) return <span className="stock stock-low">Plus que {value} en stock</span>
  return <span className="stock">En stock</span>
}

export function FavoriteButton({ product, withLabel }) {
  const { favorites, toggleFavorite } = useShop()
  const active = favorites.includes(product.id)
  const label = active ? 'Retirer des favoris' : 'Ajouter aux favoris'
  return (
    <button type="button" className={withLabel ? 'button button-quiet favorite' : 'icon-button favorite'} aria-pressed={active}
      aria-label={withLabel ? undefined : `${label} : ${product.name}`} onClick={() => toggleFavorite(product)}>
      <Heart aria-hidden="true" />{withLabel && label}
    </button>
  )
}

export function AddButton({ product }) {
  const { addToCart } = useShop()
  const [pending, setPending] = useState(false)
  const [done, setDone] = useState(false)
  const timer = useRef(null)
  useEffect(() => () => clearTimeout(timer.current), [])
  const add = async () => {
    setPending(true)
    const ok = await addToCart(product)
    setPending(false)
    if (!ok) return
    setDone(true)
    timer.current = setTimeout(() => setDone(false), 1600)
  }
  const Icon = done ? Check : ShoppingCart
  return (
    <button type="button" className="icon-button add-button" data-done={done || undefined} disabled={pending || product.stock === 0}
      aria-label={product.stock === 0 ? `${product.name} est épuisé` : `Ajouter au panier : ${product.name}`} onClick={add}>
      <Icon aria-hidden="true" />
    </button>
  )
}

export function ProductCard({ product, badge }) {
  return (
    <li className="product-card">
      <ProductImage product={product} />
      {badge && <span className="badge">{badge}</span>}
      <FavoriteButton product={product} />
      <div className="product-card-body">
        <h3><Link to={`/produits/${product.id}`}>{product.name}</Link></h3>
        <p className="muted">{CATEGORIES[product.category]}</p>
        <Stock value={product.stock} />
        <div className="product-card-foot"><strong>{formatPrice(product.price)}</strong><AddButton product={product} /></div>
      </div>
    </li>
  )
}

export function ProductGrid({ products, badge }) {
  return <ul className="grid">{products.map((p) => <ProductCard key={p.id} product={p} badge={badge} />)}</ul>
}

export function Stepper({ name, value, max, disabled, onChange }) {
  return (
    <div className="stepper" role="group" aria-label={`Quantité de ${name}`}>
      <button type="button" aria-label="Retirer un exemplaire" disabled={disabled || value <= 1} onClick={() => onChange(value - 1)}><Minus aria-hidden="true" /></button>
      <span aria-live="polite">{value}</span>
      <button type="button" aria-label="Ajouter un exemplaire" disabled={disabled || value >= max} onClick={() => onChange(value + 1)}><Plus aria-hidden="true" /></button>
    </div>
  )
}

export function Status({ value }) {
  return <span className={`status status-${value.toLowerCase()}`}>{STATUSES[value]}</span>
}

const STEPS = [
  ['PAYEE_DEMO', Package, 'Enregistrée', 'Le stock est réservé et le prix est figé.'],
  ['EXPEDIEE', Truck, 'Expédiée', 'Le colis a quitté la boutique.'],
  ['LIVREE', PackageCheck, 'Livrée', 'La commande est terminée.'],
]

export function Timeline({ status }) {
  if (status === 'ANNULEE') {
    return <Notice kind="info">Cette commande a été annulée. Elle ne sera pas expédiée.</Notice>
  }
  const reached = STEPS.findIndex(([key]) => key === status)
  return (
    <ol className="timeline">
      {STEPS.map(([key, Icon, label, text], i) => (
        <li key={key} className={i <= reached ? 'reached' : undefined} aria-current={i === reached ? 'step' : undefined}>
          <span className="timeline-icon"><Icon aria-hidden="true" /></span>
          <div><strong>{label}</strong><p className="muted">{i <= reached ? text : 'À venir'}</p></div>
        </li>
      ))}
    </ol>
  )
}


export function SectionHead({ title, lead, to, linkLabel = 'Voir tout', children }) {
  return (
    <div className="section-head">
      <div><h2>{title}</h2>{lead && <p className="muted">{lead}</p>}</div>
      {children}
      {to && <Link className="text-link" to={to}>{linkLabel}</Link>}
    </div>
  )
}

export function Pager({ page, totalPages, onChange }) {
  if (totalPages <= 1) return null
  return (
    <nav className="pager" aria-label="Pagination">
      <button type="button" className="button button-quiet" disabled={page === 0} onClick={() => onChange(page - 1)}>Page précédente</button>
      <span>Page {page + 1} sur {totalPages}</span>
      <button type="button" className="button button-quiet" disabled={page + 1 >= totalPages} onClick={() => onChange(page + 1)}>Page suivante</button>
    </nav>
  )
}

/** Volet latéral : l'élément dialog garde le focus à l'intérieur et se ferme avec Échap. */
export function Drawer({ open, onClose, side, label, children }) {
  const ref = useRef(null)
  useEffect(() => {
    const dialog = ref.current
    if (open && !dialog.open) dialog.showModal()
    if (!open && dialog.open) dialog.close()
  }, [open])
  return (
    <dialog ref={ref} className={`drawer drawer-${side}`} aria-label={label} onClose={onClose}
      onClick={(e) => { if (e.target === ref.current || e.target.closest('a')) onClose() }}>
      {open && <div className="drawer-content">{children}</div>}
    </dialog>
  )
}
