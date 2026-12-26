import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { api } from './api.js'
import { readList, writeList } from './storage.js'

/** Lecture d'une ressource avec chargement, erreur et rechargement. Un chemin nul ne demande rien. */
export function useApi(path) {
  const [state, setState] = useState({ path: null, data: null, error: null })
  const [version, setVersion] = useState(0)

  useEffect(() => {
    if (!path) return undefined
    const controller = new AbortController()
    api(path, { signal: controller.signal })
      .then((data) => setState({ path, data, error: null }))
      .catch((error) => {
        if (error.name !== 'AbortError') setState({ path, data: null, error })
      })
    return () => controller.abort()
  }, [path, version])

  const reload = useCallback(() => setVersion((v) => v + 1), [])
  const current = path !== null && state.path === path
  return { data: current ? state.data : null, error: current ? state.error : null, loading: path !== null && !current, reload }
}

/** Envoi d'un formulaire : empêche le double envoi et garde l'erreur renvoyée par l'API. */
export function useAction(action) {
  const [pending, setPending] = useState(false)
  const [error, setError] = useState(null)
  const run = async (...args) => {
    if (pending) return undefined
    setPending(true)
    setError(null)
    try {
      return await action(...args)
    } catch (e) {
      setError(e)
      return undefined
    } finally {
      setPending(false)
    }
  }
  return { run, pending, error }
}

export function useTitle(title) {
  useEffect(() => { document.title = title ? `${title} | Secure E-Commerce` : 'Secure E-Commerce' }, [title])
}

/** Liste d'identifiants gardée sur cet appareil, propre à chaque compte. */
export function useStoredList(name, owner) {
  const key = `${name}.${owner}`
  const [state, setState] = useState(() => ({ key, list: readList(key) }))
  const current = state.key === key ? state : { key, list: readList(key) }
  if (state.key !== key) setState(current)
  const save = useCallback((list) => { writeList(key, list); setState({ key, list }) }, [key])
  return [current.list, save]
}

export function useMediaQuery(query) {
  return useSyncExternalStore(
    useCallback((notify) => {
      const media = window.matchMedia(query)
      media.addEventListener('change', notify)
      return () => media.removeEventListener('change', notify)
    }, [query]),
    () => window.matchMedia(query).matches,
  )
}

/** Ferme un menu avec Échap, un clic extérieur ou la sortie du focus. */
export function useMenu() {
  const [open, setOpen] = useState(false)
  const root = useRef(null)
  useEffect(() => {
    if (!open) return undefined
    const outside = (e) => { if (!root.current?.contains(e.target)) setOpen(false) }
    const escape = (e) => {
      if (e.key !== 'Escape') return
      setOpen(false)
      root.current?.querySelector('[aria-expanded]')?.focus()
    }
    document.addEventListener('pointerdown', outside)
    document.addEventListener('focusin', outside)
    document.addEventListener('keydown', escape)
    return () => {
      document.removeEventListener('pointerdown', outside)
      document.removeEventListener('focusin', outside)
      document.removeEventListener('keydown', escape)
    }
  }, [open])
  return { open, setOpen, root }
}
