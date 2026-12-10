import { useState } from 'react'
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router'
import logo from '../assets/trimax logo.png'
import { useAdminAuth } from '../auth/useAdminAuth'

const navigationItems = [
  { label: 'Dashboard', to: '/admin', mark: 'D' },
  { label: 'Inquiries', to: '/admin/inquiries', mark: 'I' },
  { label: 'Products', to: '/admin/products', mark: 'P' },
  { label: 'Brands', to: '/admin/brands', mark: 'B' },
  { label: 'Categories', to: '/admin/categories', mark: 'C' },
  { label: 'Homepage hero', to: '/admin/homepage-hero', mark: 'H' },
  { label: 'Social media', to: '/admin/social-links', mark: 'S' },
]

const pageTitles: Record<string, string> = {
  '/admin': 'Dashboard',
  '/admin/inquiries': 'Customer inquiries',
  '/admin/products': 'Products',
  '/admin/brands': 'Brands',
  '/admin/categories': 'Categories',
  '/admin/homepage-hero': 'Homepage hero',
  '/admin/social-links': 'Social media links',
}

function AdminLayout() {
  const { user, logout } = useAdminAuth()
  const location = useLocation()
  const navigate = useNavigate()
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false)
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false)
  const [isLoggingOut, setIsLoggingOut] = useState(false)
  const pageTitle = pageTitles[location.pathname] ?? 'Admin'

  async function handleLogout() {
    if (isLoggingOut) {
      return
    }

    setIsLoggingOut(true)
    let logoutError: string | null = null

    try {
      await logout()
    } catch (error) {
      const detail = error instanceof Error ? error.message : 'The request failed.'
      logoutError = `You are signed out on this device, but the server could not confirm token revocation. ${detail}`
    }

    setIsLoggingOut(false)
    setIsMobileMenuOpen(false)
    navigate('/admin/login', {
      replace: true,
      state: logoutError ? { logoutError } : undefined,
    })
  }

  const shellClassName = [
    'admin-shell',
    isSidebarCollapsed ? 'is-sidebar-collapsed' : '',
    isMobileMenuOpen ? 'is-mobile-menu-open' : '',
  ]
    .filter(Boolean)
    .join(' ')

  return (
    <div className={shellClassName}>
      {isMobileMenuOpen && (
        <button
          className="admin-sidebar-overlay"
          type="button"
          aria-label="Close admin navigation"
          onClick={() => setIsMobileMenuOpen(false)}
        />
      )}

      <aside className="admin-sidebar" aria-label="Admin sidebar">
        <div className="admin-sidebar-brand">
          <img src={logo} alt="Trimax Auto Parts" />
          <span className="admin-sidebar-monogram" aria-hidden="true">
            T
          </span>
          <span className="admin-sidebar-brand-tag">CONTROL / 06</span>
        </div>

        <div className="admin-sidebar-section-label">WORKSPACE</div>
        <nav className="admin-sidebar-navigation" aria-label="Admin navigation">
          {navigationItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === '/admin'}
              className={({ isActive }) =>
                `admin-nav-link${isActive ? ' is-active' : ''}`
              }
              aria-label={item.label}
              title={isSidebarCollapsed ? item.label : undefined}
              onClick={() => setIsMobileMenuOpen(false)}
            >
              <span className="admin-nav-mark" aria-hidden="true">
                {item.mark}
              </span>
              <span className="admin-nav-label">{item.label}</span>
            </NavLink>
          ))}
        </nav>

        <div className="admin-sidebar-footer">
          <span className="admin-sidebar-status-dot" aria-hidden="true" />
          <span className="admin-sidebar-status-label">SECURE ADMIN SESSION</span>
        </div>
      </aside>

      <div className="admin-main-column">
        <header className="admin-topbar">
          <div className="admin-topbar-heading">
            <button
              className="admin-mobile-menu-toggle"
              type="button"
              aria-label={isMobileMenuOpen ? 'Close navigation' : 'Open navigation'}
              aria-expanded={isMobileMenuOpen}
              onClick={() => setIsMobileMenuOpen((isOpen) => !isOpen)}
            >
              <span />
              <span />
              <span />
            </button>
            <button
              className="admin-sidebar-toggle"
              type="button"
              aria-label={isSidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              aria-expanded={!isSidebarCollapsed}
              onClick={() => setIsSidebarCollapsed((isCollapsed) => !isCollapsed)}
            >
              <span aria-hidden="true">{isSidebarCollapsed ? '→' : '←'}</span>
            </button>
            <div>
              <p className="admin-topbar-eyebrow">TRIMAX AUTO PARTS / ADMIN</p>
              <h1>{pageTitle}</h1>
            </div>
          </div>

          <div className="admin-topbar-actions">
            <div className="admin-user-information">
              <span className="admin-user-avatar" aria-hidden="true">
                {user?.name.trim().charAt(0).toUpperCase() || 'A'}
              </span>
              <span className="admin-user-copy">
                <span className="admin-user-name">{user?.name ?? 'Administrator'}</span>
                <span className="admin-user-role">{user?.email ?? 'Admin account'}</span>
              </span>
            </div>
            <button
              className="admin-logout-button"
              type="button"
              disabled={isLoggingOut}
              onClick={handleLogout}
            >
              <span aria-hidden="true">↗</span>
              {isLoggingOut ? 'Signing out…' : 'Logout'}
            </button>
          </div>
        </header>

        <main className="admin-content">
          <Outlet />
        </main>
      </div>
    </div>
  )
}

export default AdminLayout
