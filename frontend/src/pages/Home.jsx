import { Link } from 'react-router'
import { ErrorState, Loading, ProductCard } from '../components/ui.jsx'
import { CATEGORIES } from '../format.js'
import { useApi, useTitle } from '../hooks.js'

const BOARD = [
  ['cle-usb-c', 'authentification'], ['coffre', 'protection'], ['cache-webcam', 'confidentialite'],
  ['ssd-chiffre', 'stockage'], ['cle-nfc', 'authentification'], ['cable-antivol', 'protection'],
]

export default function Home() {
  useTitle('')
  const { data, error, loading, reload } = useApi('/api/products?size=4')
  return (
    <>
      <section className="hero">
        <div className="wrap hero-row">
          <div>
            <h1>Protégez vos comptes, votre écran et vos papiers.</h1>
            <p className="lead">Clés de sécurité, caches webcam, disques chiffrés et coffres : du matériel simple à utiliser, choisi pour un usage quotidien.</p>
            <Link className="button" to="/produits">Voir le catalogue</Link>
          </div>
          <ul className="board" aria-hidden="true">
            {BOARD.map(([image, category]) => (
              <li key={image} className={`panel panel-${category}`}><img src={`/images/${image}.svg`} alt="" width="240" height="240" /></li>
            ))}
          </ul>
        </div>
        <svg className="key-edge" viewBox="0 0 1200 40" preserveAspectRatio="none" aria-hidden="true">
          <path d="M0 40V0h1200v40h-60l-30-24h-70l-24 16h-90l-30-26h-60l-34 30h-80l-26-18h-90l-30 22h-70l-34-28h-80l-24 14h-90l-30-20h-60l-30 30h-70l-26-16H0z" />
        </svg>
      </section>
      <section className="wrap section">
        <div className="section-head"><h2>Derniers arrivages</h2><Link to="/produits">Tout le catalogue</Link></div>
        {loading && <Loading label="Chargement des produits" />}
        {error && <ErrorState error={error} onRetry={reload} />}
        {data && <ul className="grid">{data.content.map((p) => <ProductCard key={p.id} product={p} />)}</ul>}
      </section>
      <section className="wrap section">
        <h2>Chercher par usage</h2>
        <ul className="families">
          {Object.entries(CATEGORIES).map(([key, label]) => (
            <li key={key}><Link className={`panel-${key.toLowerCase()}`} to={`/produits?categorie=${key}`}>{label}</Link></li>
          ))}
        </ul>
      </section>
    </>
  )
}
