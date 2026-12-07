import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router'
import BrandFormDialog from '../components/admin/BrandFormDialog'
import { useAdminAuth } from '../auth/useAdminAuth'
import type { AdminBrand, AdminBrandInput } from '../services/adminBrands'
import {
  createAdminBrand,
  deleteAdminBrand,
  fetchAdminBrands,
  updateAdminBrand,
} from '../services/adminBrands'

type BrandState =
  | { status: 'loading' }
  | { status: 'error'; message: string }
  | { status: 'loaded'; brands: AdminBrand[] }

const PAGE_SIZE_OPTIONS = [10, 25, 50]

function BrandTableLoading() {
  return (
    <div className="admin-brands-loading" role="status" aria-label="Loading brands">
      {Array.from({ length: 5 }, (_, index) => (
        <span key={index} />
      ))}
    </div>
  )
}

function AdminBrandsPage() {
  const { token } = useAdminAuth()
  const navigate = useNavigate()
  const [brandState, setBrandState] = useState<BrandState>({ status: 'loading' })
  const [reloadKey, setReloadKey] = useState(0)
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(PAGE_SIZE_OPTIONS[0])
  const [successMessage, setSuccessMessage] = useState('')
  const [formBrand, setFormBrand] = useState<AdminBrand | null | undefined>(undefined)
  const [deleteTarget, setDeleteTarget] = useState<AdminBrand | null>(null)
  const [deleteError, setDeleteError] = useState('')
  const [isDeleting, setIsDeleting] = useState(false)

  useEffect(() => {
    if (!token) {
      return
    }

    const controller = new AbortController()

    void fetchAdminBrands(token, controller.signal)
      .then((brands) => setBrandState({ status: 'loaded', brands }))
      .catch((error: unknown) => {
        if (controller.signal.aborted) {
          return
        }

        setBrandState({
          status: 'error',
          message: error instanceof Error ? error.message : 'The brand catalogue could not be loaded.',
        })
      })

    return () => controller.abort()
  }, [reloadKey, token])

  function retryBrands() {
    setBrandState({ status: 'loading' })
    setReloadKey((key) => key + 1)
  }

  async function saveBrand(id: number | null, input: AdminBrandInput) {
    if (!token) {
      throw new Error('Your admin session has expired. Sign in again before saving.')
    }

    const savedBrand =
      id === null
        ? await createAdminBrand(input, token)
        : await updateAdminBrand(id, input, token)

    setBrandState((current) => {
      if (current.status !== 'loaded') {
        return current
      }

      const brands =
        id === null
          ? [...current.brands, savedBrand]
          : current.brands.map((brand) => (brand.id === id ? savedBrand : brand))

      return {
        status: 'loaded',
        brands: [...brands].sort(
          (first, second) =>
            first.name.localeCompare(second.name) || first.id - second.id,
        ),
      }
    })
    setSuccessMessage(id === null ? 'Brand created successfully.' : 'Brand updated successfully.')
  }

  async function confirmDelete() {
    if (!deleteTarget || !token || isDeleting || deleteTarget.products_count > 0) {
      return
    }

    setIsDeleting(true)
    setDeleteError('')

    try {
      await deleteAdminBrand(deleteTarget.id, token)
      const deletedId = deleteTarget.id
      setBrandState((current) => {
        if (current.status !== 'loaded') {
          return current
        }

        return {
          status: 'loaded',
          brands: current.brands.filter((brand) => brand.id !== deletedId),
        }
      })
      setSuccessMessage('Brand deleted successfully.')
      setDeleteTarget(null)
    } catch (error) {
      setDeleteError(
        error instanceof Error ? error.message : 'The brand could not be deleted.',
      )
    } finally {
      setIsDeleting(false)
    }
  }

  if (!token) {
    return (
      <section className="admin-brands-error" role="alert">
        <h2>Admin session unavailable</h2>
        <p>Sign in again to manage brands.</p>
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

  const brands = brandState.status === 'loaded' ? brandState.brands : []
  const normalizedSearch = search.trim().toLocaleLowerCase()
  const filteredBrands = brands.filter(
    (brand) =>
      !normalizedSearch ||
      brand.name.toLocaleLowerCase().includes(normalizedSearch) ||
      brand.slug.toLocaleLowerCase().includes(normalizedSearch),
  )
  const totalPages = Math.max(1, Math.ceil(filteredBrands.length / pageSize))
  const currentPage = Math.min(page, totalPages)
  const firstBrandIndex = (currentPage - 1) * pageSize
  const visibleBrands = filteredBrands.slice(firstBrandIndex, firstBrandIndex + pageSize)

  return (
    <section className="admin-brands-page" aria-labelledby="admin-brands-title">
      <div className="admin-brands-heading">
        <div>
          <p className="admin-page-eyebrow">TRIMAX AUTO PARTS / CATALOGUE</p>
          <h2 id="admin-brands-title">Brands</h2>
          <p>Manage the brands represented in your product catalogue.</p>
        </div>
        <button
          className="admin-product-button is-primary"
          type="button"
          disabled={brandState.status !== 'loaded'}
          onClick={() => setFormBrand(null)}
        >
          <span aria-hidden="true">+</span>
          Add brand
        </button>
      </div>

      {successMessage && (
        <div className="admin-products-notice is-success" role="status">
          <span>{successMessage}</span>
          <button
            type="button"
            aria-label="Dismiss success message"
            onClick={() => setSuccessMessage('')}
          >
            ×
          </button>
        </div>
      )}

      <div className="admin-brands-toolbar">
        <label className="admin-products-search">
          <span aria-hidden="true">⌕</span>
          <input
            type="search"
            value={search}
            placeholder="Search brand name or slug"
            aria-label="Search all brands"
            onChange={(event) => {
              setSearch(event.target.value)
              setPage(1)
            }}
          />
        </label>
        <p>Search covers the full catalogue. The API does not provide server-side brand search.</p>
      </div>

      {brandState.status === 'loading' && <BrandTableLoading />}
      {brandState.status === 'error' && (
        <section className="admin-brands-error" role="alert">
          <h2>Could not load brands</h2>
          <p>{brandState.message}</p>
          <button
            className="admin-product-button is-primary"
            type="button"
            onClick={retryBrands}
          >
            Retry
          </button>
        </section>
      )}
      {brandState.status === 'loaded' && (
        <div className="admin-brands-table-card">
          {filteredBrands.length === 0 ? (
            <div className="admin-products-empty">
              <span aria-hidden="true">—</span>
              <h3>{search ? 'No matching brands' : 'No brands yet'}</h3>
              <p>
                {search
                  ? 'Try another brand name or slug.'
                  : 'Create a brand to associate it with products.'}
              </p>
            </div>
          ) : (
            <>
              <div className="admin-brands-table-wrap">
                <table className="admin-brands-table">
                  <thead>
                    <tr>
                      <th scope="col">Brand</th>
                      <th scope="col">Slug</th>
                      <th scope="col">Status</th>
                      <th scope="col">Products</th>
                      <th scope="col">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {visibleBrands.map((brand) => (
                      <tr key={brand.id}>
                        <td data-label="Brand">
                          <span className="admin-brand-name">{brand.name}</span>
                          {brand.description && (
                            <span className="admin-brand-description">
                              {brand.description}
                            </span>
                          )}
                        </td>
                        <td data-label="Slug">
                          <code className="admin-brand-slug">{brand.slug}</code>
                        </td>
                        <td data-label="Status">
                          <span
                            className={`admin-product-status ${
                              brand.is_active ? 'is-active' : 'is-inactive'
                            }`}
                          >
                            {brand.is_active ? 'Active' : 'Inactive'}
                          </span>
                        </td>
                        <td data-label="Products">
                          <span className="admin-brand-product-count">
                            {brand.products_count.toLocaleString()}
                          </span>
                        </td>
                        <td data-label="Actions">
                          <div className="admin-product-actions">
                            <button
                              type="button"
                              aria-label={`Edit ${brand.name}`}
                              onClick={() => setFormBrand(brand)}
                            >
                              Edit
                            </button>
                            <button
                              className="is-danger"
                              type="button"
                              aria-label={`Delete ${brand.name}`}
                              onClick={() => {
                                setDeleteError('')
                                setDeleteTarget(brand)
                              }}
                            >
                              Delete
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="admin-products-pagination">
                <p>
                  Showing {firstBrandIndex + 1}–
                  {Math.min(firstBrandIndex + pageSize, filteredBrands.length)} of{' '}
                  {filteredBrands.length}
                </p>
                <div className="admin-products-pagination-controls">
                  <label>
                    <span>Rows</span>
                    <select
                      value={pageSize}
                      onChange={(event) => {
                        setPageSize(Number(event.target.value))
                        setPage(1)
                      }}
                    >
                      {PAGE_SIZE_OPTIONS.map((size) => (
                        <option value={size} key={size}>
                          {size}
                        </option>
                      ))}
                    </select>
                  </label>
                  <button
                    type="button"
                    disabled={currentPage <= 1}
                    onClick={() => setPage((current) => Math.max(1, current - 1))}
                  >
                    Previous
                  </button>
                  <span>
                    Page {currentPage} of {totalPages}
                  </span>
                  <button
                    type="button"
                    disabled={currentPage >= totalPages}
                    onClick={() => setPage((current) => Math.min(totalPages, current + 1))}
                  >
                    Next
                  </button>
                </div>
              </div>
            </>
          )}
        </div>
      )}

      {formBrand !== undefined && (
        <BrandFormDialog
          key={formBrand?.id ?? 'new'}
          brand={formBrand}
          onClose={() => setFormBrand(undefined)}
          onSave={saveBrand}
        />
      )}

      {deleteTarget && (
        <div className="admin-product-dialog-backdrop">
          <section
            className="admin-product-dialog admin-product-confirm-dialog"
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="admin-brand-delete-title"
            aria-describedby="admin-brand-delete-description"
          >
            <div className="admin-product-dialog-header">
              <div>
                <p className="admin-page-eyebrow">CONFIRM ACTION</p>
                <h2 id="admin-brand-delete-title">Delete brand?</h2>
              </div>
              <button
                className="admin-product-dialog-close"
                type="button"
                aria-label="Close confirmation"
                disabled={isDeleting}
                onClick={() => setDeleteTarget(null)}
              >
                ×
              </button>
            </div>
            {deleteTarget.products_count > 0 ? (
              <p className="admin-brand-delete-restriction" id="admin-brand-delete-description">
                <strong>{deleteTarget.name}</strong> has {deleteTarget.products_count}{' '}
                associated {deleteTarget.products_count === 1 ? 'product' : 'products'} and
                cannot be deleted while products are associated with it. Reassign or remove
                those products first.
              </p>
            ) : (
              <p
                className="admin-product-delete-description"
                id="admin-brand-delete-description"
              >
                <strong>{deleteTarget.name}</strong> will be permanently deleted. This action
                cannot be undone.
              </p>
            )}
            {deleteError && (
              <p className="admin-product-form-error" role="alert">
                {deleteError}
              </p>
            )}
            <div className="admin-product-dialog-actions">
              <button
                className="admin-product-button is-secondary"
                type="button"
                disabled={isDeleting}
                onClick={() => setDeleteTarget(null)}
              >
                {deleteTarget.products_count > 0 ? 'Close' : 'Cancel'}
              </button>
              {deleteTarget.products_count === 0 && (
                <button
                  className="admin-product-button is-danger"
                  type="button"
                  disabled={isDeleting}
                  onClick={confirmDelete}
                >
                  {isDeleting ? 'Deleting…' : 'Delete brand'}
                </button>
              )}
            </div>
          </section>
        </div>
      )}
    </section>
  )
}

export default AdminBrandsPage
