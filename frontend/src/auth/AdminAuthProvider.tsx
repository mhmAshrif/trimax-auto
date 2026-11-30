import {
  useCallback,
  useEffect,
  useState,
  type PropsWithChildren,
} from 'react'
import { apiRequest, registerUnauthorizedHandler } from '../services/api'
import { AdminAuthContext, type AdminAuthContextValue, type AdminUser } from './adminAuthContext'

type AdminLoginResponse = {
  token: string
  token_type: 'Bearer'
  expires_at: string
  user: AdminUser
}

type AdminSession = {
  token: string
  tokenExpiresAt: string
  user: AdminUser
}

export function AdminAuthProvider({ children }: PropsWithChildren) {
  const [session, setSession] = useState<AdminSession | null>(null)

  useEffect(
    () =>
      registerUnauthorizedHandler((failedToken) => {
        setSession((current) =>
          current?.token === failedToken ? null : current,
        )
      }),
    [],
  )

  const login = useCallback(async (email: string, password: string) => {
    const response = await apiRequest<AdminLoginResponse>('v1/admin/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),
    })
    const expiryTime = Date.parse(response.expires_at)

    if (
      !response.token ||
      response.token_type !== 'Bearer' ||
      !Number.isFinite(expiryTime) ||
      expiryTime <= Date.now() ||
      response.user.role !== 'admin'
    ) {
      throw new Error('The admin login response was invalid or expired.')
    }

    setSession({
      token: response.token,
      tokenExpiresAt: response.expires_at,
      user: response.user,
    })
  }, [])

  const logout = useCallback(async () => {
    if (!session) {
      return
    }

    try {
      await apiRequest<{ message: string }>('v1/admin/logout', {
        method: 'POST',
        token: session.token,
      })
    } finally {
      setSession(null)
    }
  }, [session])

  useEffect(() => {
    if (!session) {
      return
    }

    const remainingTime = Date.parse(session.tokenExpiresAt) - Date.now()
    const timeoutId = window.setTimeout(
      () => setSession(null),
      Math.max(remainingTime, 0),
    )

    return () => window.clearTimeout(timeoutId)
  }, [session])

  const value: AdminAuthContextValue = {
    user: session?.user ?? null,
    token: session?.token ?? null,
    tokenExpiresAt: session?.tokenExpiresAt ?? null,
    isAuthenticated: session !== null,
    login,
    logout,
  }

  return <AdminAuthContext.Provider value={value}>{children}</AdminAuthContext.Provider>
}
