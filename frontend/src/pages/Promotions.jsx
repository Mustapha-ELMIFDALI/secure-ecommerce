import { CardSkeletons, ProductGrid, SectionHead } from '../components/ui.jsx'
import { WeeklyOffer } from '../components/WeeklyOffer.jsx'
import { formatPrice } from '../format.js'
import { useTitle } from '../hooks.js'
import { useShop } from '../shop.jsx'

const LIMIT = 200

export default function Promotions() {
  useTitle('Promotions')
  const { catalogue, products } = useShop()
  const affordable = products.filter((p) => p.price <= LIMIT && p.stock > 0).sort((a, b) => a.price - b.price)
  return (
    <>
      <header className="page-head"><h1>Promotions</h1><p className="muted">Une sélection renouvelée chaque lundi. Le prix affiché est toujours le prix payé, et la livraison est offerte.</p></header>
      <WeeklyOffer linked={false} />
      <section className="section">
        <SectionHead title={`À moins de ${formatPrice(LIMIT)}`} lead="Pour commencer sans gros budget." to="/produits?prix=0-200&tri=PRIX_CROISSANT" />
        {catalogue.loading && <CardSkeletons />}
        {catalogue.data && <ProductGrid products={affordable} />}
      </section>
    </>
  )
}
