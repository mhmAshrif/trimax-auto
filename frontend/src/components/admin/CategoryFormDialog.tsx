import { useState, type FormEvent } from 'react'
import { ApiRequestError } from '../../services/api'
import type { AdminCategory, AdminCategoryInput } from '../../services/adminCategories'

type CategoryFormDialogProps = {
  category: AdminCategory | null
  onClose: () => void
  onSave: (id: number | null, input: AdminCategoryInput) => Promise<void>
}

function CategoryFormDialog({ category, onClose, onSave }: CategoryFormDialogProps) {
  const [name, setName] = useState(category?.name ?? '')
  const [slug, setSlug] = useState(category?.slug ?? '')
  const [description, setDescription] = useState(category?.description ?? '')
  const [isActive, setIsActive] = useState(category?.is_active ?? true)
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
      await onSave(category?.id ?? null, {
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
        setFormError(
          error instanceof Error ? error.message : 'The category could not be saved.',
        )
      }

      setIsSaving(false)
    }
  }

  return (
    <div className="admin-product-dialog-backdrop">
      <section
        className="admin-product-dialog admin-category-form-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="admin-category-form-title"
      >
        <div className="admin-product-dialog-header">
          <div>
            <p className="admin-page-eyebrow">CATEGORY MANAGEMENT</p>
            <h2 id="admin-category-form-title">
              {category ? 'Edit category' : 'Add category'}
            </h2>
          </div>
          <button
            className="admin-product-dialog-close"
            type="button"
            aria-label="Close category form"
            disabled={isSaving}
            onClick={onClose}
          >
            ×
          </button>
        </div>

        <form className="admin-category-form" onSubmit={handleSubmit}>
          {formError && (
            <p className="admin-category-form-error" role="alert">
              {formError}
            </p>
          )}

          <div className="admin-product-field">
            <label htmlFor="admin-category-name">Category name</label>
            <input
              autoFocus
              id="admin-category-name"
              name="name"
              value={name}
              maxLength={255}
              required
              aria-invalid={Boolean(fieldErrors.name)}
              aria-describedby={fieldErrors.name ? 'admin-category-name-error' : undefined}
              onChange={(event) => {
                setName(event.target.value)
                clearFieldError('name')
              }}
            />
            {fieldErrors.name?.[0] && (
              <span className="admin-product-field-error" id="admin-category-name-error">
                {fieldErrors.name[0]}
              </span>
            )}
          </div>

          <div className="admin-product-field">
            <label htmlFor="admin-category-slug">Slug</label>
            <input
              id="admin-category-slug"
              name="slug"
              value={slug}
              maxLength={255}
              required
              aria-invalid={Boolean(fieldErrors.slug)}
              aria-describedby={fieldErrors.slug ? 'admin-category-slug-error' : undefined}
              onChange={(event) => {
                setSlug(event.target.value)
                clearFieldError('slug')
              }}
            />
            {fieldErrors.slug?.[0] && (
              <span className="admin-product-field-error" id="admin-category-slug-error">
                {fieldErrors.slug[0]}
              </span>
            )}
          </div>

          <div className="admin-product-field">
            <label htmlFor="admin-category-description">Description</label>
            <textarea
              id="admin-category-description"
              name="description"
              rows={4}
              value={description}
              aria-invalid={Boolean(fieldErrors.description)}
              aria-describedby={
                fieldErrors.description ? 'admin-category-description-error' : undefined
              }
              onChange={(event) => {
                setDescription(event.target.value)
                clearFieldError('description')
              }}
            />
            {fieldErrors.description?.[0] && (
              <span
                className="admin-product-field-error"
                id="admin-category-description-error"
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

          <label className="admin-category-active-toggle">
            <input
              name="is_active"
              type="checkbox"
              checked={isActive}
              onChange={(event) => {
                setIsActive(event.target.checked)
                clearFieldError('is_active')
              }}
            />
            <span>Active category</span>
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
              {isSaving ? 'Saving…' : category ? 'Save changes' : 'Create category'}
            </button>
          </div>
        </form>
      </section>
    </div>
  )
}

export default CategoryFormDialog
