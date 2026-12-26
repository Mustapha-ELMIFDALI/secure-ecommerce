import { useCallback, useEffect, useState } from 'react'
import { api } from './api.js'

/** Lecture d'une ressource avec chargement, erreur et rechargement. */
export function useApi(path) {
  const [state, setState] = useState({ path: null, data: null, error: null })
  const [version, setVersion] = useState(0)

  useEffect(() => {
    const controller = new AbortController()
    api(path, { signal: controller.signal })
      .then((data) => setState({ path, data, error: null }))
      .catch((error) => {
        if (error.name !== 'AbortError') setState({ path, data: null, error })
      })
    return () => controller.abort()
  }, [path, version])

  const reload = useCallback(() => setVersion((v) => v + 1), [])
  return { data: state.data, error: state.path === path ? state.error : null, loading: state.path !== path, reload }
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
