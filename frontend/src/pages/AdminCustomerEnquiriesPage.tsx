import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router'
import { useAdminAuth } from '../auth/useAdminAuth'
import {
  fetchAdminCustomerEnquiries,
  updateAdminCustomerEnquiryStatus,
  type AdminCustomerEnquiry,
  type AdminEnquiryStatus,
} from '../services/adminCustomerEnquiries'

type EnquiryState =
  | { status: 'loading' }
  | { status: 'error'; message: string }
  | {
      status: 'loaded'
      enquiries: AdminCustomerEnquiry[]
      total: number
      lastPage: number
    }

const PAGE_SIZE = 15
const statuses: AdminEnquiryStatus[] = ['pending', 'contacted', 'completed']
const statusLabels: Record<AdminEnquiryStatus, string> = {
  pending: 'Pending',
  contacted: 'Contacted',
  completed: 'Completed',
}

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

function AdminCustomerEnquiriesPage() {
  const { token } = useAdminAuth()
  const navigate = useNavigate()
  const [enquiryState, setEnquiryState] = useState<EnquiryState>({ status: 'loading' })
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState<'' | AdminEnquiryStatus>('')
  const [page, setPage] = useState(1)
  const [reloadKey, setReloadKey] = useState(0)
  const [updatingId, setUpdatingId] = useState<number | null>(null)
  const [actionError, setActionError] = useState('')
  const [successMessage, setSuccessMessage] = useState('')

  useEffect(() => {
    if (!token) {
      return
    }

    const controller = new AbortController()
    void fetchAdminCustomerEnquiries(token, controller.signal, {
      search: search.trim() || undefined,
      status: statusFilter || undefined,
      page,
      perPage: PAGE_SIZE,
    })
      .then((response) =>
        setEnquiryState({
          status: 'loaded',
          enquiries: response.data,
          total: response.meta.total,
          lastPage: Math.max(1, response.meta.last_page),
        }),
      )
      .catch((error: unknown) => {
        if (!controller.signal.aborted) {
          setEnquiryState({
            status: 'error',
            message:
              error instanceof Error ? error.message : 'Customer inquiries could not be loaded.',
          })
        }
      })

    return () => controller.abort()
  }, [page, reloadKey, search, statusFilter, token])

  async function changeStatus(enquiry: AdminCustomerEnquiry, status: AdminEnquiryStatus) {
    if (!token || status === enquiry.status || updatingId !== null) {
      return
    }

    setUpdatingId(enquiry.id)
    setActionError('')
    setSuccessMessage('')

    try {
      const updated = await updateAdminCustomerEnquiryStatus(enquiry.id, status, token)
      const remainsVisible = !statusFilter || updated.status === statusFilter
      setEnquiryState((current) =>
        current.status === 'loaded'
          ? {
              ...current,
              enquiries: current.enquiries.flatMap((item) =>
                item.id !== updated.id ? [item] : remainsVisible ? [updated] : [],
              ),
              total:
                statusFilter && enquiry.status === statusFilter && !remainsVisible
                  ? Math.max(0, current.total - 1)
                  : current.total,
            }
          : current,
      )
      setSuccessMessage(`Inquiry status changed to ${statusLabels[status]}.`)
    } catch (error) {
      setActionError(
        error instanceof Error ? error.message : 'The inquiry status could not be updated.',
      )
    } finally {
      setUpdatingId(null)
    }
  }

  if (!token) {
    return (
      <section className="admin-customer-enquiries-error" role="alert">
        <h2>Admin session unavailable</h2>
        <p>Sign in again to view customer inquiries.</p>
        <button
          className="admin-product-button is-primary"
          type="button"
          onClick={() => navigate('/admin/login', { replace: true })}
        >
          Return to login
        </button>
      </section>
    )
  }

  return (
    <section className="admin-customer-enquiries-page" aria-labelledby="admin-customer-enquiries-title">
      <div className="admin-customer-enquiries-heading">
        <div>
          <p className="admin-page-eyebrow">TRIMAX AUTO PARTS / CUSTOMER MESSAGES</p>
          <h2 id="admin-customer-enquiries-title">Customer inquiries</h2>
          <p>Review contact form submissions and keep their follow-up status up to date.</p>
        </div>
      </div>

      {successMessage && (
        <div className="admin-products-notice is-success" role="status">
          <span>{successMessage}</span>
          <button type="button" aria-label="Dismiss success message" onClick={() => setSuccessMessage('')}>
            ×
          </button>
        </div>
      )}
      {actionError && (
        <p className="admin-customer-enquiries-action-error" role="alert">
          {actionError}
        </p>
      )}

      <div className="admin-customer-enquiries-toolbar">
        <label className="admin-products-search">
          <span aria-hidden="true">⌕</span>
          <input
            type="search"
            value={search}
            placeholder="Search name, email, or phone"
            aria-label="Search customer inquiries"
            onChange={(event) => {
              setSearch(event.target.value)
              setPage(1)
            }}
          />
        </label>
        <label className="admin-customer-enquiries-filter">
          <span>Status</span>
          <select
            value={statusFilter}
            onChange={(event) => {
              setStatusFilter(event.target.value as '' | AdminEnquiryStatus)
              setPage(1)
            }}
          >
            <option value="">All statuses</option>
            {statuses.map((status) => (
              <option value={status} key={status}>{statusLabels[status]}</option>
            ))}
          </select>
        </label>
      </div>

      {enquiryState.status === 'loading' && (
        <div className="admin-customer-enquiries-loading" role="status">
          Loading customer inquiries…
        </div>
      )}
      {enquiryState.status === 'error' && (
        <section className="admin-customer-enquiries-error" role="alert">
          <h2>Could not load inquiries</h2>
          <p>{enquiryState.message}</p>
          <button
            className="admin-product-button is-primary"
            type="button"
            onClick={() => {
              setEnquiryState({ status: 'loading' })
              setReloadKey((key) => key + 1)
            }}
          >
            Retry
          </button>
        </section>
      )}

      {enquiryState.status === 'loaded' && (
        <div className="admin-customer-enquiries-card">
          <div className="admin-customer-enquiries-summary">
            <span>{enquiryState.total} {enquiryState.total === 1 ? 'inquiry' : 'inquiries'}</span>
          </div>
          {enquiryState.enquiries.length === 0 ? (
            <div className="admin-dashboard-empty">
              <span aria-hidden="true">—</span>
              <p>No customer inquiries match these filters.</p>
            </div>
          ) : (
            <div className="admin-customer-enquiry-list">
              {enquiryState.enquiries.map((enquiry) => (
                <article className="admin-customer-enquiry" key={enquiry.id}>
                  <div className="admin-customer-enquiry-heading">
                    <div>
                      <h3>{enquiry.name}</h3>
                      <time dateTime={enquiry.created_at}>
                        {formatEnquiryDate(enquiry.created_at)}
                      </time>
                    </div>
                    <div className={`admin-customer-enquiry-status is-${enquiry.status}`}>
                      <label htmlFor={`admin-enquiry-status-${enquiry.id}`}>Status</label>
                      <select
                        id={`admin-enquiry-status-${enquiry.id}`}
                        aria-label={`Status for inquiry from ${enquiry.name}`}
                        value={enquiry.status}
                        disabled={updatingId !== null}
                        onChange={(event) =>
                          void changeStatus(enquiry, event.target.value as AdminEnquiryStatus)
                        }
                      >
                        {statuses.map((status) => (
                          <option value={status} key={status}>{statusLabels[status]}</option>
                        ))}
                      </select>
                    </div>
                  </div>
                  <div className="admin-customer-enquiry-contact">
                    <span>{enquiry.email}</span>
                    <span>{enquiry.phone || 'No phone number provided'}</span>
                  </div>
                  {enquiry.subject && <h4>{enquiry.subject}</h4>}
                  {enquiry.product && (
                    <p className="admin-customer-enquiry-product">
                      Product: <strong>{enquiry.product.name}</strong>
                      {enquiry.product.sku ? ` · SKU ${enquiry.product.sku}` : ''}
                    </p>
                  )}
                  <p className="admin-customer-enquiry-message">{enquiry.message}</p>
                </article>
              ))}
            </div>
          )}
          {enquiryState.total > 0 && (
            <div className="admin-customer-enquiries-pagination">
              <span>
                Page {page} of {enquiryState.lastPage}
              </span>
              <div>
                <button
                  type="button"
                  disabled={page <= 1}
                  onClick={() => setPage((current) => Math.max(1, current - 1))}
                >
                  Previous
                </button>
                <button
                  type="button"
                  disabled={page >= enquiryState.lastPage}
                  onClick={() => setPage((current) => Math.min(enquiryState.lastPage, current + 1))}
                >
                  Next
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </section>
  )
}

export default AdminCustomerEnquiriesPage
