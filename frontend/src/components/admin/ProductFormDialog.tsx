import { useState, type FormEvent } from 'react'
import ProductImageManagerDialog from './ProductImageManagerDialog'
import ProductImagePicker from './ProductImagePicker'
import { formatImageBytes } from './productImageValidation'
import {
  ApiRequestError,
  type ApiUploadProgress,
} from '../../services/api'
import { uploadAdminProductImages } from '../../services/adminProductImages'
import type {
  AdminCatalogItem,
  AdminProduct,
  AdminProductInput,
} from '../../services/adminProducts'

type ProductFormValues = {
  brand_ids: string[]
  category_id: string
  name: string
  slug: string
  sku: string
  description: string
  price: string
  stock_quantity: string
  is_active: boolean
  is_featured: boolean
}

type ProductFormDialogProps = {
  product: AdminProduct | null
  brands: AdminCatalogItem[]
  categories: AdminCatalogItem[]
  token: string
  onClose: () => void
  onSave: (id: number | null, input: AdminProductInput) => Promise<AdminProduct>
  onComplete: (message: string) => Promise<void>
}

function getInitialValues(product: AdminProduct | null): ProductFormValues {
  return {
    brand_ids: product?.brand_ids.map(String) ?? [],
    category_id: product?.category_id ? String(product.category_id) : '',
    name: product?.name ?? '',
    slug: product?.slug ?? '',
    sku: product?.sku ?? '',
    description: product?.description ?? '',
    price: product?.price ?? '',
    stock_quantity:
      product?.stock_quantity === null || product?.stock_quantity === undefined
        ? ''
        : String(product.stock_quantity),
    is_active: product?.is_active ?? true,
    is_featured: product?.is_featured ?? false,
  }
}

function ProductFormDialog({
  product,
  brands,
  categories,
  token,
  onClose,
  onSave,
  onComplete,
}: ProductFormDialogProps) {
  const [values, setValues] = useState(() => getInitialValues(product))
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({})
  const [submitError, setSubmitError] = useState('')
  const [isSaving, setIsSaving] = useState(false)
  const [isUploading, setIsUploading] = useState(false)
  const [uploadProgress, setUploadProgress] = useState<ApiUploadProgress | null>(null)
  const [selectedImages, setSelectedImages] = useState<File[]>([])
  const [savedProduct, setSavedProduct] = useState<AdminProduct | null>(null)
  const [isManagingImages, setIsManagingImages] = useState(false)
  const [imagesReloadKey, setImagesReloadKey] = useState(0)

  function updateField<Key extends keyof ProductFormValues>(
    key: Key,
    value: ProductFormValues[Key],
  ) {
    setValues((current) => ({ ...current, [key]: value }))
    setFieldErrors((current) => {
      const next = { ...current }
      delete next[key]
      return next
    })
    setSubmitError('')
  }

  function fieldError(field: keyof ProductFormValues): string | undefined {
    return fieldErrors[field]?.[0]
  }

  const productForImageManager = savedProduct ?? product

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setFieldErrors({})
    setSubmitError('')
    setIsSaving(true)

    const input: AdminProductInput = {
      brand_ids: values.brand_ids.map(Number),
      category_id: values.category_id ? Number(values.category_id) : null,
      name: values.name.trim() || null,
      slug: values.slug.trim() || null,
      sku: values.sku.trim() || null,
      description: values.description.trim() || null,
      price: values.price === '' ? null : Number(values.price),
      stock_quantity:
        values.stock_quantity === '' ? null : Number(values.stock_quantity),
      is_active: values.is_active,
      is_featured: values.is_featured,
    }

    try {
      const currentProduct = await onSave(savedProduct?.id ?? product?.id ?? null, input)
      setSavedProduct(currentProduct)

      if (selectedImages.length > 0) {
        setIsUploading(true)
        setUploadProgress({ loaded: 0, total: null, percent: null })
        await uploadAdminProductImages(
          currentProduct.id,
          selectedImages,
          token,
          setUploadProgress,
        )
        setSelectedImages([])
      }

      await onComplete(
        product ? 'Product updated successfully.' : 'Product created successfully.',
      )
      onClose()
    } catch (error) {
      if (error instanceof ApiRequestError) {
        setFieldErrors(error.errors)
        const messages = Object.values(error.errors).flat()
        setSubmitError(messages.length > 0 ? messages.join(' ') : error.message)
      } else {
        setSubmitError(
          error instanceof Error
            ? error.message
            : 'The product and its images could not be saved.',
        )
      }
    } finally {
      setIsSaving(false)
      setIsUploading(false)
      setUploadProgress(null)
    }
  }

  return (
    <>
    <div
      className="admin-product-dialog-backdrop"
      aria-hidden={isManagingImages}
    >
      <section
        className="admin-product-dialog admin-product-form-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="admin-product-form-title"
      >
        <div className="admin-product-dialog-header">
          <div>
            <p className="admin-page-eyebrow">PRODUCT MANAGEMENT</p>
            <h2 id="admin-product-form-title">
              {product || savedProduct ? 'Edit product' : 'Add product'}
            </h2>
          </div>
          <button
            className="admin-product-dialog-close"
            type="button"
            aria-label="Close product form"
            disabled={isSaving}
            onClick={onClose}
          >
            ×
          </button>
        </div>

        <form className="admin-product-form" onSubmit={handleSubmit}>
          {submitError && (
            <p className="admin-product-form-error" role="alert">
              {submitError}
            </p>
          )}

          <div className="admin-product-form-grid">
            <div className="admin-product-field">
              <label htmlFor="admin-product-name">Product name</label>
              <input
                autoFocus
                id="admin-product-name"
                name="name"
                value={values.name}
                maxLength={255}
                aria-invalid={Boolean(fieldError('name'))}
                aria-describedby={fieldError('name') ? 'admin-product-name-error' : undefined}
                onChange={(event) => updateField('name', event.target.value)}
              />
              {fieldError('name') && (
                <span className="admin-product-field-error" id="admin-product-name-error">
                  {fieldError('name')}
                </span>
              )}
            </div>

            <div className="admin-product-field">
              <label htmlFor="admin-product-slug">Slug</label>
              <input
                id="admin-product-slug"
                name="slug"
                value={values.slug}
                maxLength={255}
                aria-invalid={Boolean(fieldError('slug'))}
                aria-describedby={fieldError('slug') ? 'admin-product-slug-error' : undefined}
                onChange={(event) => updateField('slug', event.target.value)}
              />
              {fieldError('slug') && (
                <span className="admin-product-field-error" id="admin-product-slug-error">
                  {fieldError('slug')}
                </span>
              )}
            </div>

            <div className="admin-product-field">
              <label htmlFor="admin-product-sku">SKU</label>
              <input
                id="admin-product-sku"
                name="sku"
                value={values.sku}
                maxLength={255}
                aria-invalid={Boolean(fieldError('sku'))}
                aria-describedby={fieldError('sku') ? 'admin-product-sku-error' : undefined}
                onChange={(event) => updateField('sku', event.target.value)}
              />
              {fieldError('sku') && (
                <span className="admin-product-field-error" id="admin-product-sku-error">
                  {fieldError('sku')}
                </span>
              )}
            </div>

            <div className="admin-product-field">
              <span id="admin-product-brand-label">Brand (select any that apply)</span>
              <div
                className="admin-brand-options"
                role="group"
                aria-labelledby="admin-product-brand-label"
                aria-describedby={fieldError('brand_ids') ? 'admin-product-brand-error' : undefined}
              >
                {brands.map((brand) => (
                  <label className="admin-brand-option" key={brand.id}>
                    <input
                      type="checkbox"
                      name="brand_ids"
                      value={brand.id}
                      checked={values.brand_ids.includes(String(brand.id))}
                      onChange={(event) => updateField(
                        'brand_ids',
                        event.target.checked
                          ? [...values.brand_ids, String(brand.id)]
                          : values.brand_ids.filter((id) => id !== String(brand.id)),
                      )}
                    />
                    <span>
                      {brand.name}
                      {brand.is_active === false ? ' (inactive)' : ''}
                    </span>
                  </label>
                ))}
              </div>
              {fieldError('brand_ids') && (
                <span className="admin-product-field-error" id="admin-product-brand-error">
                  {fieldError('brand_ids')}
                </span>
              )}
              <span className="admin-product-field-hint">
                Choose multiple brands if needed, or leave all unchecked.
              </span>
              {brands.length === 0 && (
                <span className="admin-product-field-hint">
                  No brands are available; you can save without one.
                </span>
              )}
            </div>

            <div className="admin-product-field">
              <label htmlFor="admin-product-category">Category</label>
              <select
                id="admin-product-category"
                name="category_id"
                value={values.category_id}
                aria-invalid={Boolean(fieldError('category_id'))}
                aria-describedby={
                  fieldError('category_id') ? 'admin-product-category-error' : undefined
                }
                onChange={(event) => updateField('category_id', event.target.value)}
              >
                <option value="">No category</option>
                {categories.map((category) => (
                  <option value={category.id} key={category.id}>
                    {category.name}
                    {category.is_active === false ? ' (inactive)' : ''}
                  </option>
                ))}
              </select>
              {fieldError('category_id') && (
                <span className="admin-product-field-error" id="admin-product-category-error">
                  {fieldError('category_id')}
                </span>
              )}
              {categories.length === 0 && (
                <span className="admin-product-field-hint">
                  No categories are available; you can save without one.
                </span>
              )}
            </div>

            <div className="admin-product-field">
              <label htmlFor="admin-product-price">Price (currency not specified)</label>
              <input
                id="admin-product-price"
                name="price"
                type="number"
                min="0"
                max="99999999.99"
                step="0.01"
                value={values.price}
                aria-invalid={Boolean(fieldError('price'))}
                aria-describedby={fieldError('price') ? 'admin-product-price-error' : undefined}
                onChange={(event) => updateField('price', event.target.value)}
              />
              {fieldError('price') && (
                <span className="admin-product-field-error" id="admin-product-price-error">
                  {fieldError('price')}
                </span>
              )}
            </div>

            <div className="admin-product-field">
              <label htmlFor="admin-product-stock">Stock quantity</label>
              <input
                id="admin-product-stock"
                name="stock_quantity"
                type="number"
                min="0"
                max="4294967295"
                step="1"
                value={values.stock_quantity}
                aria-invalid={Boolean(fieldError('stock_quantity'))}
                aria-describedby={
                  fieldError('stock_quantity') ? 'admin-product-stock-error' : undefined
                }
                onChange={(event) => updateField('stock_quantity', event.target.value)}
              />
              {fieldError('stock_quantity') && (
                <span className="admin-product-field-error" id="admin-product-stock-error">
                  {fieldError('stock_quantity')}
                </span>
              )}
            </div>

            <div className="admin-product-field is-full-width">
              <label htmlFor="admin-product-description">Description</label>
              <textarea
                id="admin-product-description"
                name="description"
                rows={4}
                value={values.description}
                aria-invalid={Boolean(fieldError('description'))}
                aria-describedby={
                  fieldError('description') ? 'admin-product-description-error' : undefined
                }
                onChange={(event) => updateField('description', event.target.value)}
              />
              {fieldError('description') && (
                <span
                  className="admin-product-field-error"
                  id="admin-product-description-error"
                >
                  {fieldError('description')}
                </span>
              )}
            </div>
          </div>

          <div className="admin-product-flags">
            <label>
              <input
                name="is_active"
                type="checkbox"
                checked={values.is_active}
                onChange={(event) => updateField('is_active', event.target.checked)}
              />
              <span>Active product</span>
            </label>
            <label>
              <input
                name="is_featured"
                type="checkbox"
                checked={values.is_featured}
                onChange={(event) => updateField('is_featured', event.target.checked)}
              />
              <span>Featured product</span>
            </label>
          </div>

          <ProductImagePicker
            files={selectedImages}
            disabled={isSaving}
            onFilesChange={setSelectedImages}
          />

          {isUploading && uploadProgress && (
            <div className="admin-image-upload-progress" role="status">
              <div>
                <span>Uploading selected images</span>
                <span>
                  {uploadProgress.percent === null
                    ? `${formatImageBytes(uploadProgress.loaded)} sent`
                    : `${uploadProgress.percent}%`}
                </span>
              </div>
              <progress
                max={100}
                value={uploadProgress.percent ?? undefined}
                aria-label="Product image upload progress"
              />
            </div>
          )}

          {productForImageManager && (
            <button
              className="admin-product-button is-secondary"
              type="button"
              disabled={isSaving}
              onClick={() => setIsManagingImages(true)}
            >
              Manage existing images
            </button>
          )}

          <div className="admin-product-dialog-actions">
            <button
              className="admin-product-button is-secondary"
              type="button"
              disabled={isSaving}
              onClick={onClose}
            >
              Cancel
            </button>
            <button
              className="admin-product-button is-primary"
              type="submit"
              disabled={isSaving}
            >
              {isSaving
                ? isUploading
                  ? 'Uploading images…'
                  : 'Saving…'
                : product || savedProduct
                  ? 'Save changes'
                  : 'Create product'}
            </button>
          </div>
        </form>
      </section>
    </div>
    {isManagingImages && productForImageManager && (
      <ProductImageManagerDialog
        key={`${productForImageManager.id}-${imagesReloadKey}`}
        productId={productForImageManager.id}
        productName={productForImageManager.name}
        token={token}
        onClose={() => {
          setIsManagingImages(false)
          setImagesReloadKey((key) => key + 1)
        }}
      />
    )}
    </>
  )
}

export default ProductFormDialog
