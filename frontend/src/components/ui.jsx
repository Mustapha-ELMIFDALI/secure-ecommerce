import { Link } from 'react-router'
import { CATEGORIES, formatPrice, STATUSES } from '../format.js'

export function Loading({ label = 'Chargement' }) {
  return <p className="state" role="status"><span className="spinner" aria-hidden="true" />{label}…</p>
}

export function ErrorState({ error, onRetry }) {
  return (
    <div className="state state-error" role="alert">
      <p>{error.message}</p>
      {onRetry && <button type="button" className="button button-quiet" onClick={onRetry}>Réessayer</button>}
    </div>
  )
}

export function Empty({ title, children }) {
  return <div className="empty"><h2>{title}</h2>{children}</div>
}

export function Notice({ kind = 'success', children }) {
  return <p className={`notice notice-${kind}`} role={kind === 'error' ? 'alert' : 'status'}>{children}</p>
}

export function Field({ label, name, error, hint, as: Control = 'input', children, ...props }) {
  const described = [hint && `${name}-hint`, error && `${name}-error`].filter(Boolean).join(' ')
  return (
    <div className="field">
      <label htmlFor={name}>{label}</label>
      <Control id={name} name={name} aria-invalid={error ? true : undefined} aria-describedby={described || undefined} {...props}>
        {children}
      </Control>
      {hint && <p className="hint" id={`${name}-hint`}>{hint}</p>}
      {error && <p className="field-error" id={`${name}-error`}>{label} : {error}</p>}
    </div>
  )
}

export function ProductImage({ product, large }) {
  return (
    <div className={`panel panel-${product.category.toLowerCase()} ${large ? 'panel-large' : ''}`}>
      {product.imageUrl && <img src={product.imageUrl} alt="" width="240" height="240" loading={large ? 'eager' : 'lazy'} />}
    </div>
  )
}

export function Stock({ value }) {
  if (value === 0) return <span className="stock stock-out">Épuisé</span>
  if (value <= 10) return <span className="stock stock-low">Plus que {value} en stock</span>
  return <span className="stock">En stock</span>
}

export function ProductCard({ product }) {
  return (
    <li className="product-card">
      <ProductImage product={product} />
      <h3><Link to={`/produits/${product.id}`}>{product.name}</Link></h3>
      <p className="muted">{CATEGORIES[product.category]}</p>
      <p className="product-card-foot"><strong>{formatPrice(product.price)}</strong><Stock value={product.stock} /></p>
    </li>
  )
}

export function Status({ value }) {
  return <span className={`status status-${value.toLowerCase()}`}>{STATUSES[value]}</span>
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
