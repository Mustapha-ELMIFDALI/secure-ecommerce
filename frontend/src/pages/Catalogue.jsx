import { useSearchParams } from 'react-router'
import { Empty, ErrorState, Loading, Pager, ProductCard } from '../components/ui.jsx'
import { CATEGORIES } from '../format.js'
import { useApi, useTitle } from '../hooks.js'

const SORTS = { NOUVEAUTES: 'Nouveautés', PRIX_CROISSANT: 'Prix croissant', PRIX_DECROISSANT: 'Prix décroissant', NOM: 'Nom' }

export default function Catalogue() {
  useTitle('Catalogue')
  const [params, setParams] = useSearchParams()
  const search = params.get('recherche') ?? ''
  const category = params.get('categorie') ?? ''
  const sort = params.get('tri') ?? 'NOUVEAUTES'
  const page = Number(params.get('page') ?? 0) || 0

  const query = new URLSearchParams({ sort, page, size: 12 })
  if (search) query.set('search', search)
  if (category) query.set('category', category)
  const { data, error, loading, reload } = useApi(`/api/products?${query}`)

  const change = (changes) => {
    const next = new URLSearchParams(params)
    next.delete('page')
    for (const [key, value] of Object.entries(changes)) {
      if (value) next.set(key, value)
      else next.delete(key)
    }
    setParams(next)
  }

  return (
    <div className="wrap page">
      <h1>Catalogue</h1>
      <form className="filters" role="search" key={search}
        onSubmit={(e) => { e.preventDefault(); change({ recherche: new FormData(e.currentTarget).get('recherche').trim() }) }}>
        <div className="field">
          <label htmlFor="recherche">Rechercher un produit</label>
          <div className="search-row">
            <input id="recherche" name="recherche" type="search" maxLength={80} defaultValue={search} />
            <button className="button">Rechercher</button>
          </div>
        </div>
        <div className="field">
          <label htmlFor="categorie">Famille</label>
          <select id="categorie" value={category} onChange={(e) => change({ categorie: e.target.value })}>
            <option value="">Toutes</option>
            {Object.entries(CATEGORIES).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
          </select>
        </div>
        <div className="field">
          <label htmlFor="tri">Trier par</label>
          <select id="tri" value={sort} onChange={(e) => change({ tri: e.target.value })}>
            {Object.entries(SORTS).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
          </select>
        </div>
      </form>
      {loading && <Loading label="Chargement des produits" />}
      {error && (error.status === 400
        ? <Empty title="Recherche non comprise"><p>Utilisez seulement des lettres, des chiffres et la ponctuation courante.</p>
            <button type="button" className="button" onClick={() => setParams({})}>Effacer les filtres</button></Empty>
        : <ErrorState error={error} onRetry={reload} />)}
      {!loading && data && (data.content.length > 0
        ? <><ul className="grid">{data.content.map((p) => <ProductCard key={p.id} product={p} />)}</ul>
            <Pager page={data.page} totalPages={data.totalPages} onChange={(p) => change({ page: String(p) })} /></>
        : <Empty title="Aucun produit trouvé"><p>Essayez un autre mot ou une autre famille.</p>
            <button type="button" className="button" onClick={() => setParams({})}>Effacer les filtres</button></Empty>)}
    </div>
  )
}
