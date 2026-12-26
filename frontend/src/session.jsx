import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { api, setSessionExpiredHandler, setToken } from './api.js'

const STORAGE_KEY = 'secure-ecommerce.session'
const SessionContext = createContext(null)

// sessionStorage : effacé à la fermeture de l'onglet. Ne contient que le jeton et le profil affiché.
function readStored() {
  try {
    const stored = JSON.parse(sessionStorage.getItem(STORAGE_KEY))
    if (stored?.token && stored.expiresAt > Date.now()) return stored
  } catch { /* contenu illisible : on repart sans session */ }
  sessionStorage.removeItem(STORAGE_KEY)
  return null
}

export function SessionProvider({ children }) {
  const [session, setSession] = useState(() => {
    const stored = readStored()
    setToken(stored?.token ?? null)
    return stored
  })
  const [expired, setExpired] = useState(false)

  const store = useCallback((next) => {
    setToken(next?.token ?? null)
    if (next) sessionStorage.setItem(STORAGE_KEY, JSON.stringify(next))
    else sessionStorage.removeItem(STORAGE_KEY)
    setSession(next)
  }, [])

  useEffect(() => {
    setSessionExpiredHandler(() => { store(null); setExpired(true) })
  }, [store])

  const login = useCallback(async (email, password) => {
    const result = await api('/api/auth/login', { method: 'POST', body: { email, password } })
    setExpired(false)
    store({ token: result.accessToken, user: result.user, expiresAt: Date.now() + result.expiresInSeconds * 1000 })
    return result.user
  }, [store])

  const logout = useCallback(async () => {
    // Le serveur révoque le jeton ; on efface la session locale même s'il ne répond pas.
    await api('/api/auth/logout', { method: 'POST' }).catch(() => {})
    store(null)
    setExpired(false)
  }, [store])

  const updateUser = useCallback((user) => store({ ...session, user }), [session, store])

  const value = useMemo(() => ({
    user: session?.user ?? null, isAdmin: session?.user?.role === 'ADMIN', expired,
    login, logout, updateUser, forget: () => store(null),
  }), [session, expired, login, logout, updateUser, store])

  return <SessionContext value={value}>{children}</SessionContext>
}

export const useSession = () => useContext(SessionContext)
