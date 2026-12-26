// Point de passage unique vers l'API : adresse, jeton, format des erreurs.
const BASE_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:8480'

let token = null
let onSessionExpired = () => {}

export const setToken = (value) => { token = value }
export const setSessionExpiredHandler = (handler) => { onSessionExpired = handler }

export class ApiError extends Error {
  constructor(status, message, errors = {}) {
    super(message)
    this.status = status
    this.errors = errors
  }
}

export async function api(path, { method = 'GET', body, signal } = {}) {
  const headers = {}
  if (body !== undefined) headers['Content-Type'] = 'application/json'
  if (token) headers.Authorization = `Bearer ${token}`

  let response
  try {
    response = await fetch(BASE_URL + path, {
      method,
      headers,
      signal,
      credentials: 'omit',
      body: body === undefined ? undefined : JSON.stringify(body),
    })
  } catch (error) {
    if (error.name === 'AbortError') throw error
    throw new ApiError(0, "L'API ne répond pas. Vérifiez qu'elle est démarrée, puis réessayez.")
  }

  if (response.status === 204) return null
  const data = await response.json().catch(() => null)
  if (response.ok) return data

  if (response.status === 401 && token) onSessionExpired()
  if (response.status === 429) {
    const minutes = Math.ceil(Number(response.headers.get('Retry-After') ?? 60) / 60)
    throw new ApiError(429, `Trop de tentatives. Réessayez dans ${minutes} minutes.`)
  }
  throw new ApiError(response.status, data?.detail ?? "La demande n'a pas abouti. Réessayez.", data?.errors)
}
