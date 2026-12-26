import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import { useLocation, useNavigate } from 'react-router'
import { api } from './api.js'
import { useApi, useMediaQuery, useStoredList } from './hooks.js'
import { useSession } from './session.jsx'
import { readList, writeList } from './storage.js'

const ShopContext = createContext(null)
const EMPTY = []

/** Panier (toujours lu sur l'API), catalogue partagé, favoris, messages et volets de l'interface. */
export function ShopProvider({ children }) {
  const { user } = useSession()
  const navigate = useNavigate()
  const location = useLocation()
  const owner = user?.id ?? 'visiteur'

  const [cartState, setCartState] = useState({ owner: null, data: null, error: null })
  const [busy, setBusy] = useState(false)
  const [toast, setToast] = useState(null)
  const [cartVisible, setCartVisible] = useState(true)
  const [drawer, setDrawer] = useState(null)
  const wide = useMediaQuery('(min-width: 1280px)')
  const [favorites, saveFavorites] = useStoredList('favoris', owner)
  const [seen, saveSeen] = useStoredList('consultes', owner)
  const catalogue = useApi('/api/products?size=50')

  const loadCart = useCallback(async (id) => {
    try {
      const data = await api('/api/cart')
      setCartState({ owner: id, data, error: null })
    } catch (error) {
      setCartState({ owner: id, data: null, error })
    }
  }, [])

  const userId = user?.id
  useEffect(() => {
    if (!userId) return undefined
    const controller = new AbortController()
    api('/api/cart', { signal: controller.signal })
      .then((data) => setCartState({ owner: userId, data, error: null }))
      .catch((error) => { if (error.name !== 'AbortError') setCartState({ owner: userId, data: null, error }) })
    return () => controller.abort()
  }, [userId])

  const timer = useRef(null)
  const notify = useCallback((text, kind = 'success', link) => {
    clearTimeout(timer.current)
    setToast({ text, kind, link })
    timer.current = setTimeout(() => setToast(null), 5000)
  }, [])

  const change = useCallback(async (request, message, id = userId) => {
    setBusy(true)
    try {
      await request()
      await loadCart(id)
      if (message) notify(message)
      return true
    } catch (error) {
      notify(error.message, 'error')
      return false
    } finally {
      setBusy(false)
    }
  }, [loadCart, notify, userId])

  const post = (productId, quantity) => api('/api/cart/items', { method: 'POST', body: { productId, quantity } })
  const added = (name, quantity) => (quantity > 1 ? `${quantity} × ${name} dans votre panier` : `${name} est dans votre panier`)

  const addToCart = useCallback(async (product, quantity = 1) => {
    if (!user) {
      navigate('/connexion', { state: { from: location.pathname + location.search, add: { id: product.id, name: product.name, quantity } } })
      return false
    }
    return change(() => post(product.id, quantity), added(product.name, quantity))
  }, [change, location, navigate, user])

  /** Après la connexion : reprend l'article demandé et les favoris choisis en visiteur. */
  const welcome = useCallback(async (signed, add) => {
    const visitor = readList('favoris.visiteur')
    if (visitor.length) {
      writeList(`favoris.${signed.id}`, [...new Set([...readList(`favoris.${signed.id}`), ...visitor])])
      writeList('favoris.visiteur', [])
    }
    if (add) await change(() => post(add.id, add.quantity), added(add.name, add.quantity), signed.id)
  }, [change])

  const setQuantity = useCallback((item, quantity) => change(
    () => (quantity === 0
      ? api(`/api/cart/items/${item.id}`, { method: 'DELETE' })
      : api(`/api/cart/items/${item.id}`, { method: 'PUT', body: { quantity } })),
    quantity === 0 ? `${item.productName} a été retiré du panier` : '',
  ), [change])

  const toggleFavorite = useCallback((product) => {
    const known = favorites.includes(product.id)
    saveFavorites(known ? favorites.filter((id) => id !== product.id) : [product.id, ...favorites])
    notify(known ? `${product.name} a été retiré de vos favoris` : `${product.name} est dans vos favoris`)
  }, [favorites, notify, saveFavorites])

  const markSeen = useCallback((id) => {
    if (seen[0] !== id) saveSeen([id, ...seen.filter((other) => other !== id)].slice(0, 12))
  }, [saveSeen, seen])

  const mine = user && cartState.owner === user.id
  const cart = mine ? cartState.data : null
  const value = useMemo(() => ({
    cart, cartError: mine ? cartState.error : null, cartLoading: Boolean(user) && !mine,
    cartCount: cart?.items.reduce((sum, item) => sum + item.quantity, 0) ?? 0,
    reloadCart: () => loadCart(userId), busy, addToCart, setQuantity, welcome,
    products: catalogue.data?.content ?? EMPTY, catalogue,
    favorites, toggleFavorite, saveFavorites, seen, saveSeen, markSeen,
    toast, notify, closeToast: () => setToast(null),
    wide, cartVisible, setCartVisible, drawer, setDrawer,
  }), [addToCart, busy, cart, cartState.error, cartVisible, catalogue, drawer, favorites, loadCart, markSeen, mine,
    notify, saveFavorites, saveSeen, seen, setQuantity, toast, toggleFavorite, user, userId, welcome, wide])

  return <ShopContext value={value}>{children}</ShopContext>
}

export const useShop = () => useContext(ShopContext)
