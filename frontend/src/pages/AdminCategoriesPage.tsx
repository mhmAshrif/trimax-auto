import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router'
import CategoryFormDialog from '../components/admin/CategoryFormDialog'
import { useAdminAuth } from '../auth/useAdminAuth'
import type {
  AdminCategory,
  AdminCategoryInput,
} from '../services/adminCategories'
import {
  createAdminCategory,
  deleteAdminCategory,
  fetchAdminCategories,
  updateAdminCategory,
} from '../services/adminCategories'

type CategoryState =
  | { status: 'loading' }
  | { status: 'error'; message: string }
  | { status: 'loaded'; categories: AdminCategory[] }

const PAGE_SIZE_OPTIONS = [10, 25, 50]

function CategoryTableLoading() {
  return (
    <div className="admin-categories-loading" role="status" aria-label="Loading categories">
      {Array.from({ length: 5 }, (_, index) => (
        <span key={index} />
      ))}
    </div>
  )
}

function AdminCategoriesPage() {
  const { token } = useAdminAuth()
  const navigate = useNavigate()
  const [categoryState, setCategoryState] = useState<CategoryState>({
    status: 'loading',
  })
  const [reloadKey, setReloadKey] = useState(0)
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(PAGE_SIZE_OPTIONS[0])
  const [successMessage, setSuccessMessage] = useState('')
  const [formCategory, setFormCategory] = useState<AdminCategory | null | undefined>(
    undefined,
  )
  const [deleteTarget, setDeleteTarget] = useState<AdminCategory | null>(null)
  const [deleteError, setDeleteError] = useState('')
  const [isDeleting, setIsDeleting] = useState(false)

  useEffect(() => {
    if (!token) {
      return
    }

    const controller = new AbortController()

    void fetchAdminCategories(token, controller.signal)
      .then((categories) => setCategoryState({ status: 'loaded', categories }))
      .catch((error: unknown) => {
        if (controller.signal.aborted) {
          return
        }

        setCategoryState({
          status: 'error',
          message:
            error instanceof Error
              ? error.message
              : 'The category catalogue could not be loaded.',
        })
      })

    return () => controller.abort()
  }, [reloadKey, token])

  function retryCategories() {
    setCategoryState({ status: 'loading' })
    setReloadKey((key) => key + 1)
  }

  async function saveCategory(id: number | null, input: AdminCategoryInput) {
    if (!token) {
      throw new Error('Your admin session has expired. Sign in again before saving.')
    }

    const savedCategory =
      id === null
        ? await createAdminCategory(input, token)
        : await updateAdminCategory(id, input, token)

    setCategoryState((current) => {
      if (current.status !== 'loaded') {
        return current
      }

      const categories =
        id === null
          ? [...current.categories, savedCategory]
          : current.categories.map((category) =>
              category.id === id ? savedCategory : category,
            )

      return {
        status: 'loaded',
        categories: [...categories].sort(
          (first, second) =>
            first.name.localeCompare(second.name) || first.id - second.id,
        ),
      }
    })
    setSuccessMessage(
      id === null ? 'Category created successfully.' : 'Category updated successfully.',
    )
  }

  async function confirmDelete() {
    if (!deleteTarget || !token || isDeleting || deleteTarget.products_count > 0) {
      return
    }

    setIsDeleting(true)
    setDeleteError('')

    try {
      await deleteAdminCategory(deleteTarget.id, token)
      const deletedId = deleteTarget.id
      setCategoryState((current) => {
        if (current.status !== 'loaded') {
          return current
        }

        return {
          status: 'loaded',
          categories: current.categories.filter((category) => category.id !== deletedId),
        }
      })
      setSuccessMessage('Category deleted successfully.')
      setDeleteTarget(null)
    } catch (error) {
      setDeleteError(
        error instanceof Error ? error.message : 'The category could not be deleted.',
      )
    } finally {
      setIsDeleting(false)
    }
  }

  if (!token) {
    return (
      <section className="admin-categories-error" role="alert">
        <h2>Admin session unavailable</h2>
        <p>Sign in again to manage categories.</p>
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

  const categories =
    categoryState.status === 'loaded' ? categoryState.categories : []
  const normalizedSearch = search.trim().toLocaleLowerCase()
  const filteredCategories = categories.filter(
    (category) =>
      !normalizedSearch ||
      category.name.toLocaleLowerCase().includes(normalizedSearch) ||
      category.slug.toLocaleLowerCase().includes(normalizedSearch),
  )
  const totalPages = Math.max(1, Math.ceil(filteredCategories.length / pageSize))
  const currentPage = Math.min(page, totalPages)
  const firstCategoryIndex = (currentPage - 1) * pageSize
  const visibleCategories = filteredCategories.slice(
    firstCategoryIndex,
    firstCategoryIndex + pageSize,
  )

  return (
    <section className="admin-categories-page" aria-labelledby="admin-categories-title">
      <div className="admin-categories-heading">
        <div>
          <p className="admin-page-eyebrow">TRIMAX AUTO PARTS / CATALOGUE</p>
          <h2 id="admin-categories-title">Categories</h2>
          <p>Organize and manage the categories used across the product catalogue.</p>
        </div>
        <button
          className="admin-product-button is-primary"
          type="button"
          disabled={categoryState.status !== 'loaded'}
          onClick={() => setFormCategory(null)}
        >
          <span aria-hidden="true">+</span>
          Add category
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

      <div className="admin-categories-toolbar">
        <label className="admin-products-search">
          <span aria-hidden="true">⌕</span>
          <input
            type="search"
            value={search}
            placeholder="Search category name or slug"
            aria-label="Search all categories"
            onChange={(event) => {
              setSearch(event.target.value)
              setPage(1)
            }}
          />
        </label>
        <p>
          Search covers the full catalogue. The API does not provide server-side category search.
        </p>
      </div>

      {categoryState.status === 'loading' && <CategoryTableLoading />}
      {categoryState.status === 'error' && (
        <section className="admin-categories-error" role="alert">
          <h2>Could not load categories</h2>
          <p>{categoryState.message}</p>
          <button
            className="admin-product-button is-primary"
            type="button"
            onClick={retryCategories}
          >
            Retry
          </button>
        </section>
      )}
      {categoryState.status === 'loaded' && (
        <div className="admin-categories-table-card">
          {filteredCategories.length === 0 ? (
            <div className="admin-products-empty">
              <span aria-hidden="true">—</span>
              <h3>{search ? 'No matching categories' : 'No categories yet'}</h3>
              <p>
                {search
                  ? 'Try another category name or slug.'
                  : 'Create a category to organize products.'}
              </p>
            </div>
          ) : (
            <>
              <div className="admin-categories-table-wrap">
                <table className="admin-categories-table">
                  <thead>
                    <tr>
                      <th scope="col">Category</th>
                      <th scope="col">Slug</th>
                      <th scope="col">Status</th>
                      <th scope="col">Products</th>
                      <th scope="col">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {visibleCategories.map((category) => (
                      <tr key={category.id}>
                        <td data-label="Category">
                          <span className="admin-category-name">{category.name}</span>
                          {category.description && (
                            <span className="admin-category-description">
                              {category.description}
                            </span>
                          )}
                        </td>
                        <td data-label="Slug">
                          <code className="admin-category-slug">{category.slug}</code>
                        </td>
                        <td data-label="Status">
                          <span
                            className={`admin-product-status ${
                              category.is_active ? 'is-active' : 'is-inactive'
                            }`}
                          >
                            {category.is_active ? 'Active' : 'Inactive'}
                          </span>
                        </td>
                        <td data-label="Products">
                          <span className="admin-category-product-count">
                            {category.products_count.toLocaleString()}
                          </span>
                        </td>
                        <td data-label="Actions">
                          <div className="admin-product-actions">
                            <button
                              type="button"
                              aria-label={`Edit ${category.name}`}
                              onClick={() => setFormCategory(category)}
                            >
                              Edit
                            </button>
                            <button
                              className="is-danger"
                              type="button"
                              aria-label={`Delete ${category.name}`}
                              onClick={() => {
                                setDeleteError('')
                                setDeleteTarget(category)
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
                  Showing {firstCategoryIndex + 1}–
                  {Math.min(firstCategoryIndex + pageSize, filteredCategories.length)} of{' '}
                  {filteredCategories.length}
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

      {formCategory !== undefined && (
        <CategoryFormDialog
          key={formCategory?.id ?? 'new'}
          category={formCategory}
          onClose={() => setFormCategory(undefined)}
          onSave={saveCategory}
        />
      )}

      {deleteTarget && (
        <div className="admin-product-dialog-backdrop">
          <section
            className="admin-product-dialog admin-product-confirm-dialog"
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="admin-category-delete-title"
            aria-describedby="admin-category-delete-description"
          >
            <div className="admin-product-dialog-header">
              <div>
                <p className="admin-page-eyebrow">CONFIRM ACTION</p>
                <h2 id="admin-category-delete-title">Delete category?</h2>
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
              <p
                className="admin-category-delete-restriction"
                id="admin-category-delete-description"
              >
                <strong>{deleteTarget.name}</strong> has {deleteTarget.products_count}{' '}
                associated {deleteTarget.products_count === 1 ? 'product' : 'products'} and
                cannot be deleted while products are associated with it. Reassign or remove
                those products first.
              </p>
            ) : (
              <p
                className="admin-product-delete-description"
                id="admin-category-delete-description"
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
                  {isDeleting ? 'Deleting…' : 'Delete category'}
                </button>
              )}
            </div>
          </section>
        </div>
      )}
    </section>
  )
}

export default AdminCategoriesPage
