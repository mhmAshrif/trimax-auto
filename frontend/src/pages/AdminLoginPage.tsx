import { useState, type FormEvent } from 'react'
import { Navigate, useLocation, useNavigate } from 'react-router'
import logo from '../assets/trimax logo.png'
import { useAdminAuth } from '../auth/useAdminAuth'
import { ApiRequestError } from '../services/api'

type ReturnLocation = {
  pathname?: unknown
  search?: unknown
  hash?: unknown
}

type LoginLocationState = {
  from?: ReturnLocation
  logoutError?: unknown
}

function getLogoutError(state: unknown): string {
  if (typeof state !== 'object' || state === null || !('logoutError' in state)) {
    return ''
  }

  const { logoutError } = state as LoginLocationState
  return typeof logoutError === 'string' ? logoutError : ''
}

function getLoginNotice(state: unknown): string {
  if (typeof state !== 'object' || state === null || !('from' in state)) {
    return ''
  }

  const destination = (state as LoginLocationState).from

  return destination &&
    typeof destination.pathname === 'string' &&
    (destination.pathname === '/admin' ||
      destination.pathname.startsWith('/admin/'))
    ? 'Sign in to continue to the requested admin page.'
    : ''
}

function getAdminDestination(state: unknown): string {
  if (typeof state !== 'object' || state === null || !('from' in state)) {
    return '/admin'
  }

  const destination = (state as LoginLocationState).from

  if (
    !destination ||
    typeof destination.pathname !== 'string' ||
    (destination.pathname !== '/admin' &&
      !destination.pathname.startsWith('/admin/'))
  ) {
    return '/admin'
  }

  const search = typeof destination.search === 'string' ? destination.search : ''
  const hash = typeof destination.hash === 'string' ? destination.hash : ''

  return `${destination.pathname}${search}${hash}`
}

function AdminLoginPage() {
  const { isAuthenticated, login } = useAdminAuth()
  const location = useLocation()
  const navigate = useNavigate()
  const loginNotice = getLoginNotice(location.state)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({})
  const [formError, setFormError] = useState(() => getLogoutError(location.state))
  const [isSubmitting, setIsSubmitting] = useState(false)

  if (isAuthenticated) {
    return <Navigate to={getAdminDestination(location.state)} replace />
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setFieldErrors({})
    setFormError('')

    const normalizedEmail = email.trim()
    const validationErrors: Record<string, string[]> = {}

    if (!normalizedEmail) {
      validationErrors.email = ['Enter your email address.']
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
      validationErrors.email = ['Enter a valid email address.']
    }

    if (!password) {
      validationErrors.password = ['Enter your password.']
    }

    if (Object.keys(validationErrors).length > 0) {
      setFieldErrors(validationErrors)
      return
    }

    setIsSubmitting(true)

    try {
      await login(normalizedEmail, password)
      setPassword('')
      navigate(getAdminDestination(location.state), { replace: true })
    } catch (error) {
      if (error instanceof ApiRequestError) {
        setFieldErrors(error.errors)
        setFormError(error.message)
      } else {
        setFormError(
          error instanceof Error ? error.message : 'Unable to sign in. Please try again.',
        )
      }
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <main className="admin-auth-page">
      <section className="admin-login-card" aria-labelledby="admin-login-title">
        <img className="admin-login-logo" src={logo} alt="Trimax Auto Parts" />
        <p className="admin-login-eyebrow">ADMIN PORTAL</p>
        <h1 id="admin-login-title">Welcome back</h1>
        <p className="admin-login-description">
          Sign in with your administrator account to continue.
        </p>
        {loginNotice && (
          <p className="admin-login-description" role="status">
            {loginNotice}
          </p>
        )}

        <form className="admin-login-form" onSubmit={handleSubmit} noValidate>
          {formError && (
            <p className="admin-login-error" role="alert">
              {formError}
            </p>
          )}

          <label htmlFor="admin-email">Email address</label>
          <input
            autoComplete="username"
            autoFocus
            id="admin-email"
            name="email"
            type="email"
            value={email}
            aria-invalid={Boolean(fieldErrors.email)}
            aria-describedby={fieldErrors.email ? 'admin-email-error' : undefined}
            onChange={(event) => {
              setEmail(event.target.value)
              setFieldErrors({})
              setFormError('')
            }}
          />
          {fieldErrors.email?.[0] && (
            <span className="admin-field-error" id="admin-email-error">
              {fieldErrors.email[0]}
            </span>
          )}

          <label htmlFor="admin-password">Password</label>
          <input
            autoComplete="current-password"
            id="admin-password"
            name="password"
            type="password"
            value={password}
            aria-invalid={Boolean(fieldErrors.password)}
            aria-describedby={fieldErrors.password ? 'admin-password-error' : undefined}
            onChange={(event) => {
              setPassword(event.target.value)
              setFieldErrors({})
              setFormError('')
            }}
          />
          {fieldErrors.password?.[0] && (
            <span className="admin-field-error" id="admin-password-error">
              {fieldErrors.password[0]}
            </span>
          )}

          <button className="admin-login-submit" type="submit" disabled={isSubmitting}>
            {isSubmitting ? 'Signing in…' : 'Sign in'}
          </button>
        </form>

        <p className="admin-login-footnote">Authorized administrators only</p>
      </section>
    </main>
  )
}

export default AdminLoginPage
