import { Link } from 'react-router'
import { CardSkeletons, ErrorState, ProductGrid, SectionHead } from '../components/ui.jsx'
import { WeeklyOffer } from '../components/WeeklyOffer.jsx'
import { useApi, useTitle } from '../hooks.js'
import { recommend } from '../offers.js'
import { useShop } from '../shop.jsx'

const SHORTCUTS = [
  ['authentification', 'cle-usb-c', 'Authentification'],
  ['confidentialite', 'cache-webcam', 'Confidentialité'],
  ['stockage', 'cle-chiffree', 'Stockage sécurisé'],
  ['protection', 'coffre', 'Protection physique'],
]

function Banner({ family, title, text, action }) {
  return (
    <Link className={`banner banner-${family}`} to={`/categories/${family}`}>
      <img src={`/images/famille-${family}.webp`} alt="" width="1280" height="853" loading="lazy" />
      <span className="banner-text"><strong>{title}</strong><span>{text}</span><span className="banner-action">{action}</span></span>
    </Link>
  )
}

function Shelf({ title, lead, to, state }) {
  return (
    <section className="section">
      <SectionHead title={title} lead={lead} to={to} />
      {state.loading && <CardSkeletons />}
      {state.error && <ErrorState error={state.error} onRetry={state.reload} />}
      {state.data && <ProductGrid products={state.data.content.slice(0, 4)} />}
    </section>
  )
}

export default function Home() {
  useTitle('')
  const { catalogue, products, favorites, seen } = useShop()
  const best = useApi('/api/products?sort=MEILLEURES_VENTES&size=4')
  const known = favorites.length + seen.length > 0
  const latest = products.slice(0, 4).map((p) => p.id)
  const suggested = recommend(products, { favorites, seen, exclude: known ? [] : latest })

  return (
    <>
      <section className="hero">
        <picture>
          <source media="(max-width: 767px)" srcSet="/images/hero-mobile.webp" width="900" height="1350" />
          <img src="/images/hero-accueil.webp" alt="" width="1536" height="1024" fetchPriority="high" />
        </picture>
        <div className="hero-text">
          <h1>Votre sécurité numérique commence ici.</h1>
          <p>Clés de sécurité, caches webcam, disques chiffrés et coffres, simples à utiliser au quotidien.</p>
          <Link className="button" to="/produits">Découvrir les produits</Link>
        </div>
      </section>

      <ul className="shortcuts" aria-label="Familles de produits">
        {SHORTCUTS.map(([family, image, label]) => (
          <li key={family}><Link className={`tile-${family}`} to={`/categories/${family}`}><span>{label}</span><img src={`/images/${image}.webp`} alt="" width="720" height="720" /></Link></li>
        ))}
      </ul>

      <div className="banners">
        <Banner family="confidentialite" title="Travaillez dehors sans être lu." text="Filtres d'écran, caches webcam et pochettes anti-ondes." action="Voir la confidentialité" />
        <Banner family="stockage" title="Vos fichiers, sous code." text="SSD et clés chiffrés." action="Voir le stockage" />
      </div>

      <WeeklyOffer />

      <Shelf title="Meilleures ventes" lead="Les produits les plus commandés dans la boutique." to="/meilleures-ventes" state={best} />

      <div className="banners banners-even">
        <Banner family="authentification" title="Un contact, et c'est vous." text="Clés de sécurité USB et NFC." action="Voir l'authentification" />
        <Banner family="protection" title="Ce qui a de la valeur reste en place." text="Câbles antivol, coffres et destructeurs." action="Voir la protection" />
      </div>

      <Shelf title="Nouveaux produits" lead="Les derniers arrivés au catalogue." to="/nouveautes" state={catalogue} />

      {suggested.length > 0 && (
        <section className="section">
          <SectionHead title="Recommandés pour vous" to="/produits"
            lead={known ? 'D\'après vos favoris et les produits consultés sur cet appareil.' : 'Des produits accessibles pour débuter. La sélection suivra vos favoris.'} />
          <ProductGrid products={suggested} />
        </section>
      )}
    </>
  )
}
