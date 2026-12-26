import { CATEGORIES } from './format.js'

const WEEK = 7 * 24 * 3600 * 1000

/** Lundi suivant à minuit : fin de la sélection en cours. */
export function endOfWeek(now) {
  const end = new Date(now)
  end.setHours(0, 0, 0, 0)
  end.setDate(end.getDate() + ((8 - end.getDay()) % 7 || 7))
  return end.getTime()
}

/** Un produit disponible par famille ; le choix change vraiment chaque lundi. */
export function weeklySelection(products, now) {
  const week = Math.round(endOfWeek(now) / WEEK)
  return Object.keys(CATEGORIES).flatMap((category) => {
    const family = products.filter((p) => p.category === category && p.stock > 0).sort((a, b) => a.id - b.id)
    return family.length ? [family[week % family.length]] : []
  })
}

/** Produits des familles déjà consultées ou aimées d'abord, sans ceux que le client connaît déjà. */
export function recommend(products, { favorites, seen, exclude = [], limit = 4 }) {
  const known = new Set([...favorites, ...seen, ...exclude])
  const interest = {}
  for (const p of products) {
    if (favorites.includes(p.id)) interest[p.category] = (interest[p.category] ?? 0) + 2
    if (seen.includes(p.id)) interest[p.category] = (interest[p.category] ?? 0) + 1
  }
  const score = (p) => (interest[p.category] ?? 0) - (known.has(p.id) ? 10 : 0)
  return products.filter((p) => p.stock > 0 && !exclude.includes(p.id))
    .sort((a, b) => score(b) - score(a) || a.price - b.price)
    .slice(0, limit)
}

/** Pour le panier : une autre famille que celles déjà choisies, un produit par famille en premier. */
export function complements(products, inCart, limit = 3) {
  const taken = new Set(products.filter((p) => inCart.includes(p.id)).map((p) => p.category))
  const free = products.filter((p) => p.stock > 0 && !inCart.includes(p.id)).sort((a, b) => a.price - b.price)
  const picked = []
  for (const pass of [(p) => !taken.has(p.category) && !picked.some((q) => q.category === p.category), () => true]) {
    for (const p of free) if (picked.length < limit && !picked.includes(p) && pass(p)) picked.push(p)
  }
  return picked
}
