function getApiBaseUrl(): string {
  const apiBaseUrl = import.meta.env.VITE_API_BASE_URL?.trim()

  if (!apiBaseUrl) {
    throw new Error(
      'VITE_API_BASE_URL is not configured. Set it to the confirmed backend base URL ending in /api.',
    )
  }

  return apiBaseUrl.replace(/\/+$/, '')
}

const API_BASE_URL = getApiBaseUrl()
const STORAGE_BASE_URL = (
  import.meta.env.VITE_STORAGE_BASE_URL ??
  API_BASE_URL.replace(/\/api\/?$/, '/storage')
).replace(/\/+$/, '')

type ApiRequestOptions = RequestInit & {
  token?: string
}

type ApiErrorPayload = {
  message?: string
  errors?: Record<string, string[]>
}

export class ApiRequestError extends Error {
  readonly status: number
  readonly errors: Record<string, string[]>

  constructor(
    message: string,
    status: number,
    errors: Record<string, string[]> = {},
  ) {
    super(message)
    this.name = 'ApiRequestError'
    this.status = status
    this.errors = errors
  }
}

export type ApiUploadProgress = {
  loaded: number
  total: number | null
  percent: number | null
}

type ApiUploadOptions = {
  token: string
  signal?: AbortSignal
  onProgress?: (progress: ApiUploadProgress) => void
}

type UnauthorizedHandler = (token: string) => void

let unauthorizedHandler: UnauthorizedHandler | null = null

export function registerUnauthorizedHandler(handler: UnauthorizedHandler): () => void {
  unauthorizedHandler = handler

  return () => {
    if (unauthorizedHandler === handler) {
      unauthorizedHandler = null
    }
  }
}

function handleUnauthorized(token: string | undefined, status: number): void {
  if (token && status === 401) {
    unauthorizedHandler?.(token)
  }
}

function isStringArrayRecord(value: unknown): value is Record<string, string[]> {
  return (
    typeof value === 'object' &&
    value !== null &&
    !Array.isArray(value) &&
    Object.values(value).every(
      (messages) =>
        Array.isArray(messages) &&
        messages.every((message) => typeof message === 'string'),
    )
  )
}

function isApiErrorPayload(value: unknown): value is ApiErrorPayload {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    return false
  }

  const payload = value as Record<string, unknown>

  return (
    (payload.message === undefined || typeof payload.message === 'string') &&
    (payload.errors === undefined || isStringArrayRecord(payload.errors))
  )
}

function getApiError(status: number, responseText: string): ApiRequestError {
  let responseBody: unknown

  try {
    responseBody = JSON.parse(responseText)
  } catch {
    responseBody = undefined
  }

  const payload = isApiErrorPayload(responseBody) ? responseBody : undefined

  return new ApiRequestError(
    payload?.message ?? `API request failed with status ${status}`,
    status,
    payload?.errors,
  )
}

export async function apiRequest<T>(
  path: string,
  options: ApiRequestOptions = {},
): Promise<T> {
  const { token, headers: requestHeaders, ...init } = options
  const headers = new Headers(requestHeaders)
  headers.set('Accept', 'application/json')
  const isHomepageHeroRequest = path.replace(/^\/+/, '') === 'v1/homepage-hero-media'

  if (token) {
    headers.set('Authorization', `Bearer ${token}`)
  }

  const response = await fetch(`${API_BASE_URL}/${path.replace(/^\/+/, '')}`, {
    ...init,
    ...(isHomepageHeroRequest ? { cache: 'no-store' as const } : {}),
    headers,
  })

  if (!response.ok) {
    handleUnauthorized(token, response.status)
    throw getApiError(response.status, await response.text())
  }

  if (response.status === 204) {
    return undefined as T
  }

  return response.json() as Promise<T>
}

export function apiUpload<T>(
  path: string,
  body: FormData,
  { token, signal, onProgress }: ApiUploadOptions,
): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const request = new XMLHttpRequest()
    const url = `${API_BASE_URL}/${path.replace(/^\/+/, '')}`
    let settled = false

    const cleanup = () => {
      signal?.removeEventListener('abort', handleSignalAbort)
    }

    const finish = (callback: () => void) => {
      if (settled) {
        return
      }

      settled = true
      cleanup()
      callback()
    }

    const handleSignalAbort = () => {
      request.abort()
      finish(() => reject(new DOMException('The operation was aborted.', 'AbortError')))
    }

    if (signal?.aborted) {
      reject(new DOMException('The operation was aborted.', 'AbortError'))
      return
    }

    request.open('POST', url)
    request.setRequestHeader('Accept', 'application/json')
    request.setRequestHeader('Authorization', `Bearer ${token}`)

    request.upload.addEventListener('progress', (event) => {
      if (!event.lengthComputable) {
        onProgress?.({ loaded: event.loaded, total: null, percent: null })
        return
      }

      onProgress?.({
        loaded: event.loaded,
        total: event.total,
        percent: Math.min(100, Math.round((event.loaded / event.total) * 100)),
      })
    })

    request.addEventListener('load', () => {
      if (request.status < 200 || request.status >= 300) {
        handleUnauthorized(token, request.status)
        finish(() => reject(getApiError(request.status, request.responseText)))
        return
      }

      if (request.status === 204) {
        finish(() => resolve(undefined as T))
        return
      }

      try {
        finish(() => resolve(JSON.parse(request.responseText) as T))
      } catch (error) {
        finish(() =>
          reject(
            error instanceof Error
              ? error
              : new Error('The upload response was not valid JSON.'),
          ),
        )
      }
    })

    request.addEventListener('error', () => {
      finish(() => reject(new Error('A network error interrupted the image upload.')))
    })

    request.addEventListener('abort', () => {
      finish(() => reject(new DOMException('The operation was aborted.', 'AbortError')))
    })

    request.addEventListener('timeout', () => {
      finish(() => reject(new Error('The image upload timed out.')))
    })

    signal?.addEventListener('abort', handleSignalAbort, { once: true })
    request.send(body)
  })
}

export function apiAssetUrl(path: string): string {
  if (/^https?:\/\//i.test(path)) {
    return path
  }

  if (path.startsWith('/')) {
    const apiOrigin = new URL(API_BASE_URL).origin
    return new URL(path, apiOrigin).toString()
  }

  const safePath = path
    .split('/')
    .filter((segment) => segment !== '' && segment !== '.' && segment !== '..')
    .map(encodeURIComponent)
    .join('/')

  return new URL(safePath, `${STORAGE_BASE_URL}/`).toString()
}
