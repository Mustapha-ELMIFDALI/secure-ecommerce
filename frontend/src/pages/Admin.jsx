import { useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import { api } from '../api.js'
import { ErrorState, Field, Loading, Notice, Pager, Status } from '../components/ui.jsx'
import { CATEGORIES, formatDate, formatPrice, NEXT_STATUSES, STATUSES } from '../format.js'
import { useAction, useApi, useTitle } from '../hooks.js'
import { useShop } from '../shop.jsx'

const TABS = { produits: ['Produits', Products], commandes: ['Commandes', Orders], utilisateurs: ['Utilisateurs', Users] }

export default function Admin() {
  useTitle('Administration')
  const [params, setParams] = useSearchParams()
  const current = params.get('vue') in TABS ? params.get('vue') : 'produits'
  const View = TABS[current][1]
  return (
    <>
      <header className="page-head"><h1>Administration</h1></header>
      <nav className="tabs" aria-label="Sections d'administration">
        {Object.entries(TABS).map(([key, [label]]) => (
          <button key={key} type="button" aria-current={key === current ? 'page' : undefined} onClick={() => setParams({ vue: key })}>{label}</button>
        ))}
      </nav>
      <View />
    </>
  )
}

function Products() {
  const [page, setPage] = useState(0)
  const { data, error, loading, reload } = useApi(`/api/products?sort=NOM&size=20&page=${page}`)
  const [editing, setEditing] = useState(null)
  const [message, setMessage] = useState('')
  const dialog = useRef(null)
  const { catalogue } = useShop()

  const open = (product) => { save.reset(); setEditing(product); setMessage(''); dialog.current.showModal() }
  const save = useSave(async (form) => {
    const body = {
      name: form.get('name'), description: form.get('description'), category: form.get('category'),
      price: Number(form.get('price')), stock: Number(form.get('stock')), imageUrl: form.get('imageUrl') || null,
    }
    if (editing?.id) await api(`/api/products/${editing.id}`, { method: 'PUT', body })
    else await api('/api/products', { method: 'POST', body })
    dialog.current.close()
    setMessage(editing?.id ? `« ${body.name} » modifié.` : `« ${body.name} » ajouté au catalogue.`)
    reload()
    catalogue.reload()
  })
  const remove = useAction(async (product) => {
    if (!window.confirm(`Supprimer « ${product.name} » du catalogue ? Cette action est définitive.`)) return
    await api(`/api/products/${product.id}`, { method: 'DELETE' })
    setMessage(`« ${product.name} » supprimé.`)
    reload()
    catalogue.reload()
  })
  const errors = save.error?.errors ?? {}

  return (
    <section className="box">
      <div className="section-head"><h2>Catalogue</h2><button type="button" className="button" onClick={() => open({})}>Ajouter un produit</button></div>
      {message && <Notice>{message}</Notice>}
      {remove.error && <Notice kind="error">{remove.error.message}</Notice>}
      {loading && <Loading />}
      {error && <ErrorState error={error} onRetry={reload} />}
      {data && (
        <div className="table-scroll">
          <table>
            <thead><tr><th>Produit</th><th>Famille</th><th className="num">Prix</th><th className="num">Stock</th><th>Actions</th></tr></thead>
            <tbody>
              {data.content.map((p) => (
                <tr key={p.id}>
                  <td><span className="cell-product">{p.imageUrl && <img src={p.imageUrl} alt="" width="40" height="40" loading="lazy" />}{p.name}</span></td><td>{CATEGORIES[p.category]}</td><td className="num">{formatPrice(p.price)}</td><td className="num">{p.stock}</td>
                  <td className="actions">
                    <button type="button" className="link" aria-label={`Modifier ${p.name}`} onClick={() => open(p)}>Modifier</button>
                    <button type="button" className="link link-danger" aria-label={`Supprimer ${p.name}`} disabled={remove.pending} onClick={() => remove.run(p)}>Supprimer</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {data && <Pager page={data.page} totalPages={data.totalPages} onChange={setPage} />}
      <dialog ref={dialog} className="modal" aria-labelledby="titre-produit" onClose={() => setEditing(null)}>
        {editing && (
          <form onSubmit={(e) => { e.preventDefault(); save.run(new FormData(e.currentTarget)) }}>
            <h2 id="titre-produit">{editing.id ? 'Modifier le produit' : 'Ajouter un produit'}</h2>
            <Field label="Nom" name="name" defaultValue={editing.name} error={errors.name} minLength={2} maxLength={120} required />
            <Field label="Description" name="description" as="textarea" rows={3} defaultValue={editing.description} error={errors.description} minLength={2} maxLength={1000} required />
            <Field label="Famille" name="category" as="select" defaultValue={editing.category} error={errors.category} required>
              {Object.entries(CATEGORIES).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
            </Field>
            <div className="two-columns">
              <Field label="Prix (MAD)" name="price" type="number" step="0.01" min="0.01" max="99999.99" defaultValue={editing.price} error={errors.price} required />
              <Field label="Stock" name="stock" type="number" min="0" max="100000" defaultValue={editing.stock ?? 0} error={errors.stock} required />
            </div>
            <Field label="Image" name="imageUrl" defaultValue={editing.imageUrl ?? ''} error={errors.imageUrl} hint="Facultatif. Image locale, par exemple /images/coffre.webp." maxLength={200} />
            {save.error && <Notice kind="error">{save.error.message}</Notice>}
            <div className="dialog-actions">
              <button type="button" className="button button-quiet" onClick={() => dialog.current.close()}>Annuler</button>
              <button className="button" disabled={save.pending}>Enregistrer</button>
            </div>
          </form>
        )}
      </dialog>
    </section>
  )
}

/** useAction, avec effacement de l'erreur quand on rouvre le formulaire. */
function useSave(action) {
  const [hidden, setHidden] = useState(false)
  const base = useAction(action)
  return { ...base, error: hidden ? null : base.error, reset: () => setHidden(true), run: (...args) => { setHidden(false); return base.run(...args) } }
}

function Orders() {
  const [page, setPage] = useState(0)
  const { data, error, loading, reload } = useApi(`/api/admin/orders?page=${page}`)
  const change = useAction(async (id, status) => {
    await api(`/api/admin/orders/${id}/status`, { method: 'PATCH', body: { status } })
    reload()
  })
  return (
    <section className="box">
      <h2>Commandes</h2>
      {change.error && <Notice kind="error">{change.error.message}</Notice>}
      {loading && <Loading />}
      {error && <ErrorState error={error} onRetry={reload} />}
      {data?.content.length === 0 && <p className="muted">Aucune commande pour le moment.</p>}
      {data?.content.length > 0 && (
        <div className="table-scroll">
          <table>
            <thead><tr><th>Commande</th><th>Client</th><th>Date</th><th>Statut</th><th className="num">Total</th><th>Actions</th></tr></thead>
            <tbody>
              {data.content.map((o) => (
                <tr key={o.id}>
                  <td><Link to={`/commandes/${o.id}`}>Commande {o.id}</Link></td><td>{o.customerName}<br /><span className="muted">{o.customerEmail}</span></td>
                  <td>{formatDate(o.createdAt)}</td><td><Status value={o.status} /></td><td className="num">{formatPrice(o.total)}</td>
                  <td className="actions">
                    {NEXT_STATUSES[o.status].map((next) => (
                      <button key={next} type="button" className="link" disabled={change.pending} aria-label={`Passer la commande ${o.id} à ${STATUSES[next]}`} onClick={() => change.run(o.id, next)}>{STATUSES[next]}</button>
                    ))}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {data && <Pager page={data.page} totalPages={data.totalPages} onChange={setPage} />}
    </section>
  )
}

function Users() {
  const [page, setPage] = useState(0)
  const { data, error, loading, reload } = useApi(`/api/admin/users?page=${page}`)
  return (
    <section className="box">
      <h2>Utilisateurs</h2>
      {loading && <Loading />}
      {error && <ErrorState error={error} onRetry={reload} />}
      {data && (
        <div className="table-scroll">
          <table>
            <thead><tr><th>Nom</th><th>E-mail</th><th>Rôle</th><th>Inscription</th></tr></thead>
            <tbody>
              {data.content.map((u) => (
                <tr key={u.id}><td>{u.name}</td><td>{u.email}</td><td>{u.role === 'ADMIN' ? 'Administrateur' : 'Utilisateur'}</td><td>{formatDate(u.createdAt)}</td></tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {data && <Pager page={data.page} totalPages={data.totalPages} onChange={setPage} />}
    </section>
  )
}
