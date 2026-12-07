import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router'
import ProductImageManagerDialog from '../components/admin/ProductImageManagerDialog'
import ProductFormDialog from '../components/admin/ProductFormDialog'
import { useAdminAuth } from '../auth/useAdminAuth'
import type {
  AdminProduct,
  AdminProductCatalog,
  AdminProductInput,
} from '../services/adminProducts'
import {
  createAdminProduct,
  deleteAdminProduct,
  fetchAdminProduct,
  fetchAdminProductCatalog,
  updateAdminProduct,
} from '../services/adminProducts'

type CatalogState =
  | { status: 'loading' }
  | { status: 'error'; message: string }
  | { status: 'loaded'; catalog: AdminProductCatalog }

type ProductDetailsState =
  | { status: 'loading' }
  | { status: 'error'; message: string }
  | { status: 'loaded'; product: AdminProduct }

const PAGE_SIZE_OPTIONS = [10, 25, 50]

function ProductTableLoading() {
  return (
    <div className="admin-products-loading" role="status" aria-label="Loading products">
      {Array.from({ length: 5 }, (_, index) => (
        <span key={index} />
      ))}
    </div>
  )
}

function ProductDetailsDialog({
  state,
  onClose,
  onRetry,
}: {
  state: ProductDetailsState
  onClose: () => void
  onRetry: () => void
}) {
  return (
    <div className="admin-product-dialog-backdrop">
      <section
        className="admin-product-dialog admin-product-details-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="admin-product-details-title"
      >
        <div className="admin-product-dialog-header">
          <div>
            <p className="admin-page-eyebrow">PRODUCT DETAILS</p>
            <h2 id="admin-product-details-title">
              {state.status === 'loaded' ? state.product.name : 'Product details'}
            </h2>
          </div>
          <button
            className="admin-product-dialog-close"
            type="button"
            aria-label="Close product details"
            onClick={onClose}
          >
            ×
          </button>
        </div>

        {state.status === 'loading' && (
          <div className="admin-product-details-loading" role="status">
            Loading product details…
          </div>
        )}
        {state.status === 'error' && (
          <div className="admin-product-dialog-error" role="alert">
            <p>{state.message}</p>
            <button type="button" onClick={onRetry}>
              Retry
            </button>
          </div>
        )}
        {state.status === 'loaded' && (
          <dl className="admin-product-details-grid">
            <div>
              <dt>SKU</dt>
              <dd>{state.product.sku || '—'}</dd>
            </div>
            <div>
              <dt>Slug</dt>
              <dd>{state.product.slug}</dd>
            </div>
            <div>
              <dt>Brand</dt>
              <dd>{state.product.brands.map((brand) => brand.name).join(', ') || '—'}</dd>
            </div>
            <div>
              <dt>Category</dt>
              <dd>{state.product.category?.name ?? '—'}</dd>
            </div>
            <div>
              <dt>Price (currency not specified)</dt>
              <dd>{state.product.price ?? '—'}</dd>
            </div>
            <div>
              <dt>Stock quantity</dt>
              <dd>{state.product.stock_quantity ?? '—'}</dd>
            </div>
            <div>
              <dt>Status</dt>
              <dd>{state.product.is_active ? 'Active' : 'Inactive'}</dd>
            </div>
            <div>
              <dt>Featured</dt>
              <dd>{state.product.is_featured ? 'Yes' : 'No'}</dd>
            </div>
            <div className="is-full-width">
              <dt>Description</dt>
              <dd>{state.product.description || '—'}</dd>
            </div>
          </dl>
        )}
      </section>
    </div>
  )
}

function AdminProductsPage() {
  const { token } = useAdminAuth()
  const navigate = useNavigate()
  const [catalogState, setCatalogState] = useState<CatalogState>({
    status: 'loading',
  })
  const [reloadKey, setReloadKey] = useState(0)
  const [search, setSearch] = useState('')
  const [pageSize, setPageSize] = useState(PAGE_SIZE_OPTIONS[0])
  const [page, setPage] = useState(1)
  const [successMessage, setSuccessMessage] = useState('')
  const [formProduct, setFormProduct] = useState<AdminProduct | null | undefined>(
    undefined,
  )
  const [deleteTarget, setDeleteTarget] = useState<AdminProduct | null>(null)
  const [deleteError, setDeleteError] = useState('')
  const [isDeleting, setIsDeleting] = useState(false)
  const [viewingProductId, setViewingProductId] = useState<number | null>(null)
  const [detailsState, setDetailsState] = useState<ProductDetailsState>({
    status: 'loading',
  })
  const [detailsReloadKey, setDetailsReloadKey] = useState(0)
  const [imageProduct, setImageProduct] = useState<AdminProduct | null>(null)

  useEffect(() => {
    if (!token) {
      return
    }

    const controller = new AbortController()

    void fetchAdminProductCatalog(token, controller.signal)
      .then((catalog) => setCatalogState({ status: 'loaded', catalog }))
      .catch((error: unknown) => {
        if (controller.signal.aborted) {
          return
        }

        setCatalogState({
          status: 'error',
          message:
            error instanceof Error ? error.message : 'The product catalogue could not be loaded.',
        })
      })

    return () => controller.abort()
  }, [reloadKey, token])

  useEffect(() => {
    if (viewingProductId === null || !token) {
      return
    }

    const controller = new AbortController()

    void fetchAdminProduct(viewingProductId, token, controller.signal)
      .then((product) => setDetailsState({ status: 'loaded', product }))
      .catch((error: unknown) => {
        if (controller.signal.aborted) {
          return
        }

        setDetailsState({
          status: 'error',
          message:
            error instanceof Error ? error.message : 'Product details could not be loaded.',
        })
      })

    return () => controller.abort()
  }, [detailsReloadKey, token, viewingProductId])

  function retryCatalog() {
    setCatalogState({ status: 'loading' })
    setReloadKey((key) => key + 1)
  }

  function retryDetails() {
    setDetailsState({ status: 'loading' })
    setDetailsReloadKey((key) => key + 1)
  }

  async function saveProduct(
    id: number | null,
    input: AdminProductInput,
  ): Promise<AdminProduct> {
    if (!token) {
      throw new Error('Your admin session has expired. Sign in again before saving.')
    }

    const savedProduct =
      id === null
        ? await createAdminProduct(input, token)
        : await updateAdminProduct(id, input, token)

    setCatalogState((current) => {
      if (current.status !== 'loaded') {
        return current
      }

      const products =
        id === null
          ? [...current.catalog.products, savedProduct].sort(
              (first, second) => first.id - second.id,
            )
          : current.catalog.products.map((product) =>
              product.id === id ? savedProduct : product,
            )

      return {
        status: 'loaded',
        catalog: { ...current.catalog, products },
      }
    })
    return savedProduct
  }

  async function completeProductSave(message: string) {
    if (!token) {
      throw new Error('Your admin session has expired. Sign in again to refresh products.')
    }

    const controller = new AbortController()
    const refreshedCatalog = await fetchAdminProductCatalog(token, controller.signal)
    setCatalogState({ status: 'loaded', catalog: refreshedCatalog })
    setSuccessMessage(message)
  }

  async function confirmDelete() {
    if (!deleteTarget || !token || isDeleting) {
      return
    }

    setIsDeleting(true)
    setDeleteError('')

    try {
      await deleteAdminProduct(deleteTarget.id, token)
      const deletedId = deleteTarget.id
      setCatalogState((current) => {
        if (current.status !== 'loaded') {
          return current
        }

        return {
          status: 'loaded',
          catalog: {
            ...current.catalog,
            products: current.catalog.products.filter((product) => product.id !== deletedId),
          },
        }
      })
      setSuccessMessage('Product deleted successfully.')
      setDeleteTarget(null)
    } catch (error) {
      setDeleteError(
        error instanceof Error ? error.message : 'The product could not be deleted.',
      )
    } finally {
      setIsDeleting(false)
    }
  }

  function openProductDetails(product: AdminProduct) {
    setDetailsState({ status: 'loading' })
    setViewingProductId(product.id)
  }

  if (!token) {
    return (
      <section className="admin-products-error" role="alert">
        <h2>Admin session unavailable</h2>
        <p>Sign in again to manage products.</p>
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

  const catalog = catalogState.status === 'loaded' ? catalogState.catalog : null
  const normalizedSearch = search.trim().toLocaleLowerCase()
  const filteredProducts =
    catalog?.products.filter((product) => {
      if (!normalizedSearch) {
        return true
      }

      return [
        product.name,
        product.slug,
        product.sku ?? '',
        product.brands.map((brand) => brand.name).join(', '),
        product.category?.name ?? '',
      ].some((value) => value.toLocaleLowerCase().includes(normalizedSearch))
    }) ?? []
  const totalPages = Math.max(1, Math.ceil(filteredProducts.length / pageSize))
  const currentPage = Math.min(page, totalPages)
  const firstProductIndex = (currentPage - 1) * pageSize
  const visibleProducts = filteredProducts.slice(
    firstProductIndex,
    firstProductIndex + pageSize,
  )

  return (
    <section className="admin-products-page" aria-labelledby="admin-products-title">
      <div className="admin-products-heading">
        <div>
          <p className="admin-page-eyebrow">TRIMAX AUTO PARTS / CATALOGUE</p>
          <h2 id="admin-products-title">Products</h2>
          <p>Review and manage product details, inventory, and visibility.</p>
        </div>
        <button
          className="admin-product-button is-primary"
          type="button"
          disabled={catalogState.status !== 'loaded'}
          onClick={() => setFormProduct(null)}
        >
          <span aria-hidden="true">+</span>
          Add product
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

      <div className="admin-products-toolbar">
        <label className="admin-products-search">
          <span aria-hidden="true">⌕</span>
          <input
            type="search"
            value={search}
            placeholder="Search name, SKU, brand, or category"
            aria-label="Search all products"
            onChange={(event) => {
              setSearch(event.target.value)
              setPage(1)
            }}
          />
        </label>
        <p className="admin-products-search-note">
          Search covers the full catalogue. The API does not provide server-side product search.
        </p>
      </div>

      {catalogState.status === 'loading' && <ProductTableLoading />}
      {catalogState.status === 'error' && (
        <section className="admin-products-error" role="alert">
          <h2>Could not load products</h2>
          <p>{catalogState.message}</p>
          <button
            className="admin-product-button is-primary"
            type="button"
            onClick={retryCatalog}
          >
            Retry
          </button>
        </section>
      )}
      {catalogState.status === 'loaded' && (
        <div className="admin-products-table-card">
          {catalog.brands.length === 0 || catalog.categories.length === 0 ? (
            <p className="admin-products-catalog-warning" role="status">
              Brand and category are optional. Add catalogue entries when you want to include them.
            </p>
          ) : null}
          {filteredProducts.length === 0 ? (
            <div className="admin-products-empty">
              <span aria-hidden="true">—</span>
              <h3>{search ? 'No matching products' : 'No products yet'}</h3>
              <p>
                {search
                  ? 'Try another name, SKU, brand, or category.'
                  : 'Create a product to start building the catalogue.'}
              </p>
            </div>
          ) : (
            <>
              <div className="admin-products-table-wrap">
                <table className="admin-products-table">
                  <thead>
                    <tr>
                      <th scope="col">Product</th>
                      <th scope="col">Brand</th>
                      <th scope="col">Category</th>
                      <th scope="col">Price</th>
                      <th scope="col">Stock</th>
                      <th scope="col">Status</th>
                      <th scope="col">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {visibleProducts.map((product) => (
                      <tr key={product.id}>
                        <td data-label="Product">
                          <span className="admin-product-name">{product.name}</span>
                          <span className="admin-product-sku">
                            SKU {product.sku || '—'}
                          </span>
                        </td>
                        <td data-label="Brand">{product.brands.map((brand) => brand.name).join(', ') || '—'}</td>
                        <td data-label="Category">{product.category?.name ?? '—'}</td>
                        <td data-label="Price">{product.price ?? '—'}</td>
                        <td data-label="Stock">{product.stock_quantity ?? '—'}</td>
                        <td data-label="Status">
                          <span
                            className={`admin-product-status ${
                              product.is_active ? 'is-active' : 'is-inactive'
                            }`}
                          >
                            {product.is_active ? 'Active' : 'Inactive'}
                          </span>
                        </td>
                        <td data-label="Actions">
                          <div className="admin-product-actions">
                            <button
                              type="button"
                              aria-label={`View ${product.name}`}
                              onClick={() => openProductDetails(product)}
                            >
                              View
                            </button>
                            <button
                              type="button"
                              aria-label={`Manage images for ${product.name}`}
                              onClick={() => setImageProduct(product)}
                            >
                              Images
                            </button>
                            <button
                              type="button"
                              aria-label={`Edit ${product.name}`}
                              onClick={() => setFormProduct(product)}
                            >
                              Edit
                            </button>
                            <button
                              className="is-danger"
                              type="button"
                              aria-label={`Delete ${product.name}`}
                              onClick={() => {
                                setDeleteError('')
                                setDeleteTarget(product)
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
                  Showing {filteredProducts.length === 0 ? 0 : firstProductIndex + 1}–
                  {Math.min(firstProductIndex + pageSize, filteredProducts.length)} of{' '}
                  {filteredProducts.length}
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

      {formProduct !== undefined && catalog && (
        <ProductFormDialog
          key={formProduct?.id ?? 'new'}
          product={formProduct}
          brands={catalog.brands}
          categories={catalog.categories}
          token={token}
          onClose={() => setFormProduct(undefined)}
          onSave={saveProduct}
          onComplete={completeProductSave}
        />
      )}

      {deleteTarget && (
        <div className="admin-product-dialog-backdrop">
          <section
            className="admin-product-dialog admin-product-confirm-dialog"
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="admin-product-delete-title"
            aria-describedby="admin-product-delete-description"
          >
            <div className="admin-product-dialog-header">
              <div>
                <p className="admin-page-eyebrow">CONFIRM ACTION</p>
                <h2 id="admin-product-delete-title">Delete product?</h2>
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
            <p className="admin-product-delete-description" id="admin-product-delete-description">
              <strong>{deleteTarget.name}</strong> will be permanently deleted. This also removes
              any uploaded image files associated with the product. This action cannot be undone.
            </p>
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
                Cancel
              </button>
              <button
                className="admin-product-button is-danger"
                type="button"
                disabled={isDeleting}
                onClick={confirmDelete}
              >
                {isDeleting ? 'Deleting…' : 'Delete product'}
              </button>
            </div>
          </section>
        </div>
      )}

      {viewingProductId !== null && (
        <ProductDetailsDialog
          state={detailsState}
          onClose={() => setViewingProductId(null)}
          onRetry={retryDetails}
        />
      )}
      {imageProduct && (
        <ProductImageManagerDialog
          productId={imageProduct.id}
          productName={imageProduct.name}
          token={token}
          onClose={() => setImageProduct(null)}
        />
      )}
    </section>
  )
}

export default AdminProductsPage
