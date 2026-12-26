// Préférences gardées dans le navigateur : identifiants de produits et état de l'affichage, jamais de jeton.
const PREFIX = 'secure-ecommerce.'

export function readList(key) {
  try {
    const list = JSON.parse(localStorage.getItem(PREFIX + key))
    return Array.isArray(list) ? list.filter((v) => typeof v === 'number' || typeof v === 'string').slice(0, 100) : []
  } catch {
    return []
  }
}

export function writeList(key, list) {
  try {
    localStorage.setItem(PREFIX + key, JSON.stringify(list.slice(0, 100)))
  } catch { /* stockage plein ou bloqué : la liste reste valable pour cette visite */ }
}

export const clearLists = (owner) => {
  for (const name of ['favoris', 'consultes', 'lus']) localStorage.removeItem(`${PREFIX}${name}.${owner}`)
}
