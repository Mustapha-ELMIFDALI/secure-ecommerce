import { useEffect, useState } from 'react'
import { endOfWeek, weeklySelection } from '../offers.js'
import { useShop } from '../shop.jsx'
import { CardSkeletons, ErrorState, ProductGrid, SectionHead } from './ui.jsx'

function Countdown({ end, onEnd }) {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    const id = setInterval(() => {
      setNow(Date.now())
      if (Date.now() >= end) onEnd()
    }, 1000)
    return () => clearInterval(id)
  }, [end, onEnd])
  const left = Math.max(0, Math.floor((end - now) / 1000))
  const parts = [[Math.floor(left / 86400), 'jours'], [Math.floor(left / 3600) % 24, 'heures'], [Math.floor(left / 60) % 60, 'min'], [left % 60, 's']]
  return (
    <div className="countdown">
      <span className="sr-only">La sélection change lundi à minuit.</span>
      <span className="countdown-label" aria-hidden="true">Nouvelle sélection dans</span>
      {parts.map(([value, unit]) => <span key={unit} className="countdown-part" aria-hidden="true"><strong>{String(value).padStart(2, '0')}</strong>{unit}</span>)}
    </div>
  )
}

export function WeeklyOffer({ linked = true }) {
  const { catalogue, products } = useShop()
  const [now, setNow] = useState(() => Date.now())
  const [renew] = useState(() => () => setNow(Date.now()))
  const selection = weeklySelection(products, now)
  return (
    <section className="section offer">
      <SectionHead title="Offres spéciales" lead="Un produit par famille, renouvelé chaque lundi." to={linked ? '/promotions' : undefined}>
        <Countdown end={endOfWeek(now)} onEnd={renew} />
      </SectionHead>
      {catalogue.loading && <CardSkeletons />}
      {catalogue.error && <ErrorState error={catalogue.error} onRetry={catalogue.reload} />}
      {catalogue.data && <ProductGrid products={selection} badge="Cette semaine" />}
    </section>
  )
}
