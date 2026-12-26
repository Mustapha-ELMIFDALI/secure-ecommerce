const money = new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'MAD' })
const day = new Intl.DateTimeFormat('fr-FR', { dateStyle: 'long' })

export const formatPrice = (value) => money.format(value)
export const formatDate = (value) => day.format(new Date(value))

export const CATEGORIES = {
  AUTHENTIFICATION: 'Authentification',
  CONFIDENTIALITE: 'Confidentialité',
  STOCKAGE: 'Stockage sécurisé',
  PROTECTION: 'Protection physique',
}

export const STATUSES = {
  PAYEE_DEMO: 'Enregistrée',
  EXPEDIEE: 'Expédiée',
  LIVREE: 'Livrée',
  ANNULEE: 'Annulée',
}

// Reflet de la règle serveur, uniquement pour n'afficher que les choix utiles.
export const NEXT_STATUSES = { PAYEE_DEMO: ['EXPEDIEE', 'ANNULEE'], EXPEDIEE: ['LIVREE'], LIVREE: [], ANNULEE: [] }
