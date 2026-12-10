import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { useAdminAuth } from '../auth/useAdminAuth'
import {
  fetchAdminDashboardData,
  type AdminDashboardData,
  type AdminDashboardEnquiry,
} from '../services/adminDashboard'

type DashboardState =
  | { status: 'loading' }
  | { status: 'error'; message: string }
  | { status: 'loaded'; data: AdminDashboardData }

const enquiryStatuses = {
  pending: 'Pending',
  contacted: 'Contacted',
  completed: 'Completed',
} as const

function formatEnquiryDate(value: string): string {
  const date = new Date(value)

  if (Number.isNaN(date.getTime())) {
    return 'Date unavailable'
  }

  return new Intl.DateTimeFormat(undefined, {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(date)
}

function DashboardLoadingState() {
  return (
    <div className="admin-dashboard-loading" role="status" aria-label="Loading dashboard data">
      <div className="admin-dashboard-metrics">
        {Array.from({ length: 5 }, (_, index) => (
          <div className="admin-metric-card is-loading" key={index}>
            <span />
            <span />
            <span />
          </div>
        ))}
      </div>
      <div className="admin-dashboard-recent is-loading">
        <span />
        <span />
        <span />
      </div>
    </div>
  )
}

function DashboardErrorState({
  message,
  onRetry,
}: {
  message: string
  onRetry: () => void
}) {
  return (
    <section className="admin-dashboard-error" role="alert">
      <p className="admin-page-eyebrow">DATA UNAVAILABLE</p>
      <h2>Could not load dashboard data</h2>
      <p>{message}</p>
      <button type="button" onClick={onRetry}>
        Retry
      </button>
    </section>
  )
}

function MetricCard({
  label,
  value,
  index,
}: {
  label: string
  value: number
  index: string
}) {
  return (
    <article className="admin-metric-card">
      <div className="admin-metric-card-heading">
        <p>{label}</p>
        <span aria-hidden="true">{index}</span>
      </div>
      <strong>{value.toLocaleString()}</strong>
      <div className="admin-metric-indicator">
        <span aria-hidden="true" />
        Live API data
      </div>
    </article>
  )
}

function RecentEnquiryRow({ enquiry }: { enquiry: AdminDashboardEnquiry }) {
  const date = formatEnquiryDate(enquiry.created_at)

  return (
    <tr>
      <td>
        <span className="admin-enquiry-name">{enquiry.name}</span>
        <span className="admin-enquiry-email">{enquiry.email}</span>
      </td>
      <td className="admin-enquiry-subject">
        {enquiry.subject || enquiry.message}
      </td>
      <td>
        <span className={`admin-enquiry-status is-${enquiry.status}`}>
          <span aria-hidden="true" />
          {enquiryStatuses[enquiry.status]}
        </span>
      </td>
      <td>
        {date === 'Date unavailable' ? (
          date
        ) : (
          <time dateTime={enquiry.created_at}>{date}</time>
        )}
      </td>
    </tr>
  )
}

function RecentEnquiries({ enquiries }: { enquiries: AdminDashboardEnquiry[] }) {
  return (
    <section className="admin-dashboard-recent" aria-labelledby="admin-recent-enquiries">
      <div className="admin-dashboard-section-heading">
        <div>
          <p className="admin-page-eyebrow">LATEST ACTIVITY</p>
          <h2 id="admin-recent-enquiries">Recent customer enquiries</h2>
        </div>
        <div className="admin-dashboard-recent-actions">
          <span className="admin-recent-count">{enquiries.length} shown</span>
          <Link className="admin-dashboard-all-link" to="/admin/inquiries">
            View all inquiries
          </Link>
        </div>
      </div>

      {enquiries.length === 0 ? (
        <div className="admin-dashboard-empty">
          <span aria-hidden="true">—</span>
          <p>No customer enquiries have been received yet.</p>
        </div>
      ) : (
        <div className="admin-enquiry-table-wrap">
          <table className="admin-enquiry-table">
            <thead>
              <tr>
                <th scope="col">Customer</th>
                <th scope="col">Subject</th>
                <th scope="col">Status</th>
                <th scope="col">Received</th>
              </tr>
            </thead>
            <tbody>
              {enquiries.map((enquiry) => (
                <RecentEnquiryRow key={enquiry.id} enquiry={enquiry} />
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  )
}

function AdminDashboardPage() {
  const { token } = useAdminAuth()
  const navigate = useNavigate()
  const [reloadKey, setReloadKey] = useState(0)
  const [dashboardState, setDashboardState] = useState<DashboardState>({
    status: 'loading',
  })

  useEffect(() => {
    if (!token) {
      return
    }

    const controller = new AbortController()

    void fetchAdminDashboardData(token, controller.signal)
      .then((data) => setDashboardState({ status: 'loaded', data }))
      .catch((error: unknown) => {
        if (controller.signal.aborted) {
          return
        }

        setDashboardState({
          status: 'error',
          message:
            error instanceof Error ? error.message : 'An unexpected error occurred.',
        })
      })

    return () => controller.abort()
  }, [reloadKey, token])

  function retry() {
    setDashboardState({ status: 'loading' })
    setReloadKey((key) => key + 1)
  }

  if (!token) {
    return (
      <DashboardErrorState
        message="The admin access token is missing. Sign in again to load dashboard data."
        onRetry={() => navigate('/admin/login', { replace: true })}
      />
    )
  }

  return (
    <section className="admin-dashboard" aria-labelledby="admin-dashboard-title">
      <div className="admin-dashboard-intro">
        <div>
          <p className="admin-page-eyebrow">TRIMAX AUTO PARTS / LIVE OVERVIEW</p>
          <h2 id="admin-dashboard-title">Dashboard</h2>
          <p>Current catalogue totals and the latest customer activity.</p>
        </div>
      </div>

      {dashboardState.status === 'loading' && <DashboardLoadingState />}
      {dashboardState.status === 'error' && (
        <DashboardErrorState message={dashboardState.message} onRetry={retry} />
      )}
      {dashboardState.status === 'loaded' && (
        <>
          <div className="admin-dashboard-metrics">
            <MetricCard
              label="Total products"
              value={dashboardState.data.totalProducts}
              index="01"
            />
            <MetricCard
              label="Active products"
              value={dashboardState.data.activeProducts}
              index="02"
            />
            <MetricCard
              label="Total brands"
              value={dashboardState.data.totalBrands}
              index="03"
            />
            <MetricCard
              label="Total categories"
              value={dashboardState.data.totalCategories}
              index="04"
            />
            <MetricCard
              label="Pending enquiries"
              value={dashboardState.data.pendingEnquiries}
              index="05"
            />
          </div>
          <RecentEnquiries enquiries={dashboardState.data.recentEnquiries} />
        </>
      )}
    </section>
  )
}

export default AdminDashboardPage
