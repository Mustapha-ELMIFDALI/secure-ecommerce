import { useEffect, useState } from 'react'
import { Link, useParams, useSearchParams } from 'react-router'
import { api } from '../api.js'
import { CardSkeletons, Empty, ErrorState, Pager, ProductGrid } from '../components/ui.jsx'
import { CATEGORIES } from '../format.js'
import { useTitle } from '../hooks.js'
import NotFound from './NotFound.jsx'

const SORTS = { NOUVEAUTES: 'Nouveautés', MEILLEURES_VENTES: 'Meilleures ventes', PRIX_CROISSANT: 'Prix croissant', PRIX_DECROISSANT: 'Prix décroissant', NOM: 'Nom' }
const PRICES = { '0-200': 'Moins de 200 MAD', '200-500': 'De 200 à 500 MAD', '500-100000': 'Plus de 500 MAD' }

export const FAMILIES = {
  AUTHENTIFICATION: { title: 'Authentification', lead: 'Prouver que c\'est bien vous, d\'un contact ou d\'un doigt.' },
  CONFIDENTIALITE: { title: 'Confidentialité', lead: 'Garder l\'écran, la caméra et le téléphone à l\'abri des regards.' },
  STOCKAGE: { title: 'Stockage sécurisé', lead: 'Des fichiers illisibles pour qui n\'a pas le code.' },
  PROTECTION: { title: 'Protection physique', lead: 'Attacher, enfermer ou détruire ce qui ne doit pas partir.' },
}

/** L'API filtre par texte et famille. Prix et disponibilité sont appliqués ici, sur toutes les pages de résultats. */
function useProducts({ search, category, sort, page, price, inStock }) {
  const [state, setState] = useState({ key: null })
  const [version, setVersion] = useState(0)
  const key = JSON.stringify([search, category, sort, page, price, inStock])

  useEffect(() => {
    const controller = new AbortController()
    const local = price || inStock
    const load = (number) => {
      const query = new URLSearchParams({ sort, page: number, size: local ? 50 : 12 })
      if (search) query.set('search', search)
      if (category) query.set('category', category)
      return api(`/api/products?${query}`, { signal: controller.signal })
    }
    const run = async () => {
      const first = await load(local ? 0 : page)
      if (!local) return { items: first.content, total: first.totalElements, totalPages: first.totalPages }
      const all = [...first.content]
      for (let number = 1; number < first.totalPages; number += 1) all.push(...(await load(number)).content)
      const [min, max] = price ? price.split('-').map(Number) : [0, Infinity]
      const items = all.filter((p) => p.price >= min && p.price <= max && (!inStock || p.stock > 0))
      return { items, total: items.length, totalPages: 1 }
    }
    run().then((data) => setState({ key, data })).catch((error) => { if (error.name !== 'AbortError') setState({ key, error }) })
    return () => controller.abort()
  }, [key, search, category, sort, page, price, inStock, version])

  const current = state.key === key
  return { data: current ? state.data : null, error: current ? state.error : null, loading: !current, reload: () => setVersion((v) => v + 1) }
}

export default function Catalogue({ title = 'Tous les produits', lead, sort: fixedSort }) {
  const { famille } = useParams()
  const [params, setParams] = useSearchParams()
  const fixedCategory = famille?.toUpperCase()
  const unknown = fixedCategory !== undefined && !(fixedCategory in FAMILIES)
  const family = FAMILIES[fixedCategory]

  const search = params.get('recherche') ?? ''
  const category = fixedCategory ?? params.get('categorie') ?? ''
  const sort = fixedSort ?? params.get('tri') ?? 'NOUVEAUTES'
  const price = params.get('prix') in PRICES ? params.get('prix') : ''
  const inStock = params.get('stock') === 'oui'
  const page = Math.max(0, Number(params.get('page')) || 0)
  const { data, error, loading, reload } = useProducts({ search, category: unknown ? '' : category, sort, page, price, inStock })
  const heading = family?.title ?? (search ? `Résultats pour « ${search} »` : title)
  useTitle(unknown ? 'Page introuvable' : heading)
  if (unknown) return <NotFound />

  const change = (changes) => {
    const next = new URLSearchParams(params)
    next.delete('page')
    for (const [name, value] of Object.entries(changes)) {
      if (value) next.set(name, value)
      else next.delete(name)
    }
    setParams(next)
  }
  const familyLink = (value) => {
    const next = new URLSearchParams(params)
    next.delete('page')
    if (value) next.set('categorie', value)
    else next.delete('categorie')
    return `?${next}`
  }
  const filtered = search || price || inStock || (!fixedCategory && category)

  return (
    <>
      {family
        ? (
          <header className={`banner banner-large banner-${famille}`}>
            <img src={`/images/famille-${famille}.webp`} alt="" width="1280" height="853" />
            <div className="banner-text"><h1>{family.title}</h1><p>{family.lead}</p></div>
          </header>
        )
        : <header className="page-head"><h1>{heading}</h1>{lead && <p className="muted">{lead}</p>}</header>}

      <div className="filters">
        {!fixedCategory && (
          <nav className="chips" aria-label="Filtrer par famille">
            {[['', 'Toutes'], ...Object.entries(CATEGORIES)].map(([value, label]) => (
              <Link key={value} to={familyLink(value)} aria-current={category === value ? 'true' : undefined}>{label}</Link>
            ))}
          </nav>
        )}
        <div className="filter-row">
          <div className="field">
            <label htmlFor="prix">Prix</label>
            <select id="prix" value={price} onChange={(e) => change({ prix: e.target.value })}>
              <option value="">Tous les prix</option>
              {Object.entries(PRICES).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
            </select>
          </div>
          {!fixedSort && (
            <div className="field">
              <label htmlFor="tri">Trier par</label>
              <select id="tri" value={sort} onChange={(e) => change({ tri: e.target.value })}>
                {Object.entries(SORTS).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
              </select>
            </div>
          )}
          <label className="check"><input type="checkbox" checked={inStock} onChange={(e) => change({ stock: e.target.checked ? 'oui' : '' })} />En stock seulement</label>
          <p className="muted filter-count" role="status">{data ? `${data.total} produit${data.total > 1 ? 's' : ''}` : ' '}</p>
          {filtered && <button type="button" className="link" onClick={() => setParams({})}>Effacer les filtres</button>}
        </div>
      </div>

      {loading && <CardSkeletons count={8} />}
      {error && (error.status === 400
        ? <div className="box"><Empty title="Recherche non comprise"><p className="muted">Utilisez seulement des lettres, des chiffres et la ponctuation courante.</p>
            <button type="button" className="button" onClick={() => setParams({})}>Effacer la recherche</button></Empty></div>
        : <ErrorState error={error} onRetry={reload} />)}
      {data && (data.items.length > 0
        ? <><h2 className="sr-only">Produits trouvés</h2><ProductGrid products={data.items} /><Pager page={page} totalPages={data.totalPages} onChange={(p) => change({ page: String(p) })} /></>
        : <div className="box"><Empty title="Aucun produit trouvé"><p className="muted">Essayez un autre mot, un autre prix ou une autre famille.</p>
            <button type="button" className="button" onClick={() => setParams({})}>Effacer les filtres</button></Empty></div>)}
    </>
  )
}
