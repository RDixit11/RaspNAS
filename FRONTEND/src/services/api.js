// Wspólny klient HTTP dla API koordynatora — /api jest proxowane przez Vite (dev) i nginx (prod).
export class ApiError extends Error {
  constructor(message, status) {
    super(message)
    this.status = status
  }
}

// Wygasła sesja (np. po restarcie koordynatora) — AuthProvider wylogowuje wtedy użytkownika
let onUnauthorized = null

export function setUnauthorizedHandler(handler) {
  onUnauthorized = handler
}

const MESSAGES = {
  'Invalid username or password': 'Nieprawidłowa nazwa użytkownika lub hasło.',
  'Administrator access required': 'Ta operacja wymaga uprawnień administratora.',
  'Write access denied': 'Nie masz prawa zapisu w tym udziale.',
  'View access denied': 'Nie masz dostępu do tego udziału.',
  'Share not found': 'Nie znaleziono udziału.',
  'File not found': 'Nie znaleziono pliku.',
  'Invalid path': 'Niepoprawna ścieżka.',
  'User not found': 'Nie znaleziono użytkownika.',
  'Username already exists': 'Ta nazwa użytkownika jest już zajęta.',
  'Token has expired': 'Sesja wygasła — zaloguj się ponownie.',
  'Token has been revoked': 'Sesja została zakończona — zaloguj się ponownie.',
}

const SESSION_ENDED = new Set([401, 422])

function messageFrom(status, data) {
  const text = data?.error ?? data?.msg
  if (typeof text === 'string') return MESSAGES[text] ?? text
  if (status >= 500) return 'Serwer NAS nie odpowiada — czy backend jest uruchomiony?'
  return `Błąd serwera (${status}).`
}

async function errorMessage(response) {
  try {
    return messageFrom(response.status, await response.json())
  } catch {
    return messageFrom(response.status, null)
  }
}

async function send(path, { body, headers, ...options } = {}) {
  const isForm = body instanceof FormData
  let response
  try {
    response = await fetch(`/api${path}`, {
      ...options,
      headers: { ...(body !== undefined && !isForm ? { 'Content-Type': 'application/json' } : {}), ...headers },
      body: body !== undefined && !isForm ? JSON.stringify(body) : body,
    })
  } catch {
    throw new ApiError('Brak połączenia z serwerem NAS.', 0)
  }

  if (SESSION_ENDED.has(response.status) && !path.startsWith('/auth/')) onUnauthorized?.()
  if (!response.ok) throw new ApiError(await errorMessage(response), response.status)
  return response
}

export async function api(path, options) {
  const response = await send(path, options)
  return response.status === 204 ? null : response.json()
}

export async function apiBlob(path, body) {
  const response = await send(path, { method: 'POST', body })
  return response.blob()
}

// Wysyłanie z postępem (fetch go nie raportuje) — onProgress(wysłane bajty, wszystkie bajty)
export function apiUpload(path, form, onProgress) {
  return new Promise((resolve, reject) => {
    const request = new XMLHttpRequest()
    request.open('POST', `/api${path}`)
    request.responseType = 'json'
    request.upload.onprogress = (event) => event.lengthComputable && onProgress?.(event.loaded, event.total)
    request.onerror = () => reject(new ApiError('Brak połączenia z serwerem NAS.', 0))
    request.onload = () => {
      if (SESSION_ENDED.has(request.status)) onUnauthorized?.()
      if (request.status >= 200 && request.status < 300) resolve(request.response)
      else reject(new ApiError(messageFrom(request.status, request.response), request.status))
    }
    request.send(form)
  })
}
