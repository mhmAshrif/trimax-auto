import { useState, type FormEvent } from 'react'
import { ApiRequestError } from '../../services/api'
import type { AdminBrand, AdminBrandInput } from '../../services/adminBrands'

type BrandFormDialogProps = {
  brand: AdminBrand | null
  onClose: () => void
  onSave: (id: number | null, input: AdminBrandInput) => Promise<void>
}

function BrandFormDialog({ brand, onClose, onSave }: BrandFormDialogProps) {
  const [name, setName] = useState(brand?.name ?? '')
  const [slug, setSlug] = useState(brand?.slug ?? '')
  const [description, setDescription] = useState(brand?.description ?? '')
  const [isActive, setIsActive] = useState(brand?.is_active ?? true)
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({})
  const [formError, setFormError] = useState('')
  const [isSaving, setIsSaving] = useState(false)

  function clearFieldError(field: string) {
    setFieldErrors((current) => {
      const next = { ...current }
      delete next[field]
      return next
    })
    setFormError('')
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setFieldErrors({})
    setFormError('')
    setIsSaving(true)

    try {
      await onSave(brand?.id ?? null, {
        name: name.trim(),
        slug: slug.trim(),
        description: description.trim() || null,
        is_active: isActive,
      })
      onClose()
    } catch (error) {
      if (error instanceof ApiRequestError) {
        setFieldErrors(error.errors)
        setFormError(error.message)
      } else {
        setFormError(error instanceof Error ? error.message : 'The brand could not be saved.')
      }

      setIsSaving(false)
    }
  }

  return (
    <div className="admin-product-dialog-backdrop">
      <section
        className="admin-product-dialog admin-brand-form-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="admin-brand-form-title"
      >
        <div className="admin-product-dialog-header">
          <div>
            <p className="admin-page-eyebrow">BRAND MANAGEMENT</p>
            <h2 id="admin-brand-form-title">{brand ? 'Edit brand' : 'Add brand'}</h2>
          </div>
          <button
            className="admin-product-dialog-close"
            type="button"
            aria-label="Close brand form"
            disabled={isSaving}
            onClick={onClose}
          >
            ×
          </button>
        </div>

        <form className="admin-brand-form" onSubmit={handleSubmit}>
          {formError && (
            <p className="admin-brand-form-error" role="alert">
              {formError}
            </p>
          )}

          <div className="admin-product-field">
            <label htmlFor="admin-brand-name">Brand name</label>
            <input
              autoFocus
              id="admin-brand-name"
              name="name"
              value={name}
              maxLength={255}
              required
              aria-invalid={Boolean(fieldErrors.name)}
              aria-describedby={fieldErrors.name ? 'admin-brand-name-error' : undefined}
              onChange={(event) => {
                setName(event.target.value)
                clearFieldError('name')
              }}
            />
            {fieldErrors.name?.[0] && (
              <span className="admin-product-field-error" id="admin-brand-name-error">
                {fieldErrors.name[0]}
              </span>
            )}
          </div>

          <div className="admin-product-field">
            <label htmlFor="admin-brand-slug">Slug</label>
            <input
              id="admin-brand-slug"
              name="slug"
              value={slug}
              maxLength={255}
              required
              aria-invalid={Boolean(fieldErrors.slug)}
              aria-describedby={fieldErrors.slug ? 'admin-brand-slug-error' : undefined}
              onChange={(event) => {
                setSlug(event.target.value)
                clearFieldError('slug')
              }}
            />
            {fieldErrors.slug?.[0] && (
              <span className="admin-product-field-error" id="admin-brand-slug-error">
                {fieldErrors.slug[0]}
              </span>
            )}
          </div>

          <div className="admin-product-field">
            <label htmlFor="admin-brand-description">Description</label>
            <textarea
              id="admin-brand-description"
              name="description"
              rows={4}
              value={description}
              aria-invalid={Boolean(fieldErrors.description)}
              aria-describedby={
                fieldErrors.description ? 'admin-brand-description-error' : undefined
              }
              onChange={(event) => {
                setDescription(event.target.value)
                clearFieldError('description')
              }}
            />
            {fieldErrors.description?.[0] && (
              <span
                className="admin-product-field-error"
                id="admin-brand-description-error"
              >
                {fieldErrors.description[0]}
              </span>
            )}
          </div>

          {fieldErrors.is_active?.[0] && (
            <p className="admin-product-field-error" role="alert">
              {fieldErrors.is_active[0]}
            </p>
          )}

          <label className="admin-brand-active-toggle">
            <input
              name="is_active"
              type="checkbox"
              checked={isActive}
              onChange={(event) => {
                setIsActive(event.target.checked)
                clearFieldError('is_active')
              }}
            />
            <span>Active brand</span>
          </label>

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
              {isSaving ? 'Saving…' : brand ? 'Save changes' : 'Create brand'}
            </button>
          </div>
        </form>
      </section>
    </div>
  )
}

export default BrandFormDialog
