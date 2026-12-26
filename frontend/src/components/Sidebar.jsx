import { BadgePercent, ClipboardList, EyeOff, HardDrive, Heart, House, KeyRound, LayoutGrid, LifeBuoy, Settings, Shield, Sparkles, TrendingUp, Truck } from 'lucide-react'
import { Link, NavLink } from 'react-router'
import { CATEGORIES } from '../format.js'

const MAIN = [
  ['/', House, 'Accueil'],
  ['/categories', LayoutGrid, 'Toutes les catégories'],
  ['/promotions', BadgePercent, 'Promotions'],
  ['/nouveautes', Sparkles, 'Nouveautés'],
  ['/meilleures-ventes', TrendingUp, 'Meilleures ventes'],
  ['/favoris', Heart, 'Mes favoris'],
  ['/commandes', ClipboardList, 'Mes commandes'],
  ['/suivi', Truck, 'Suivi de commande'],
  ['/parametres', Settings, 'Paramètres'],
  ['/assistance', LifeBuoy, 'Assistance'],
]
const FAMILY_ICONS = { AUTHENTIFICATION: KeyRound, CONFIDENTIALITE: EyeOff, STOCKAGE: HardDrive, PROTECTION: Shield }

export default function Sidebar() {
  return (
    <div className="sidebar">
      <nav aria-label="Navigation principale">
        <ul>
          {MAIN.map(([to, Icon, label]) => (
            <li key={to}><NavLink to={to} end={to === '/' || to === '/categories'} title={label}><Icon aria-hidden="true" /><span>{label}</span></NavLink></li>
          ))}
        </ul>
      </nav>
      <nav aria-labelledby="titre-familles">
        <h2 id="titre-familles">Familles de produits</h2>
        <ul>
          {Object.entries(CATEGORIES).map(([key, label]) => {
            const Icon = FAMILY_ICONS[key]
            return (
              <li key={key}>
                <NavLink to={`/categories/${key.toLowerCase()}`} title={label}>
                  <span className={`family-icon tile-${key.toLowerCase()}`}><Icon aria-hidden="true" /></span><span>{label}</span>
                </NavLink>
              </li>
            )
          })}
        </ul>
      </nav>
      <Link className="help-card" to="/assistance">
        <LifeBuoy aria-hidden="true" /><span><strong>Besoin d'aide ?</strong><span className="muted">Commande, compte, sécurité</span></span>
      </Link>
      <Link className="promo-card" to="/promotions">
        <img src="/images/hero-mobile.webp" alt="" width="900" height="1350" loading="lazy" />
        <strong>Équipez-vous une bonne fois.</strong><span>Voir la sélection</span>
      </Link>
    </div>
  )
}
