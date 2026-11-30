import { createContext } from 'react'

export type AdminUser = {
  id: number
  name: string
  email: string
  role: 'admin'
}

export type AdminAuthContextValue = {
  user: AdminUser | null
  token: string | null
  tokenExpiresAt: string | null
  isAuthenticated: boolean
  login: (email: string, password: string) => Promise<void>
  logout: () => Promise<void>
}

export const AdminAuthContext = createContext<AdminAuthContextValue | null>(null)
