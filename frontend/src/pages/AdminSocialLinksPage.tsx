import { useEffect, useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router'
import { useAdminAuth } from '../auth/useAdminAuth'
import { ApiRequestError } from '../services/api'
import {
  createAdminSocialLink,
  deleteAdminSocialLink,
  fetchAdminSocialLinks,
  socialPlatforms,
  updateAdminSocialLink,
  type SocialMediaLink,
  type SocialMediaLinkInput,
  type SocialPlatform,
} from '../services/socialLinks'

type LinkState =
  | { status: 'loading' }
  | { status: 'error'; message: string }
  | { status: 'loaded'; links: SocialMediaLink[] }

const platformLabels: Record<SocialPlatform, string> = {
  facebook: 'Facebook',
  instagram: 'Instagram',
  linkedin: 'LinkedIn',
  tiktok: 'TikTok',
}

type SocialLinkFormDialogProps = {
  link: SocialMediaLink | null
  availablePlatforms: SocialPlatform[]
  onClose: () => void
  onSave: (id: number | null, input: SocialMediaLinkInput) => Promise<void>
}

function SocialLinkFormDialog({
  link,
  availablePlatforms,
  onClose,
  onSave,
}: SocialLinkFormDialogProps) {
  const [platform, setPlatform] = useState<SocialPlatform>(
    link?.platform ?? availablePlatforms[0] ?? 'facebook',
  )
  const [url, setUrl] = useState(link?.url ?? '')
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
      await onSave(link?.id ?? null, { platform, url: url.trim() })
      onClose()
    } catch (error) {
      if (error instanceof ApiRequestError) {
        setFieldErrors(error.errors)
        setFormError(error.message)
      } else {
        setFormError(
          error instanceof Error ? error.message : 'The social media link could not be saved.',
        )
      }

      setIsSaving(false)
    }
  }

  return (
    <div className="admin-product-dialog-backdrop">
      <section
        className="admin-product-dialog admin-social-link-form-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="admin-social-link-form-title"
      >
        <div className="admin-product-dialog-header">
          <div>
            <p className="admin-page-eyebrow">SOCIAL MEDIA MANAGEMENT</p>
            <h2 id="admin-social-link-form-title">
              {link ? 'Edit social link' : 'Add social link'}
            </h2>
          </div>
          <button
            className="admin-product-dialog-close"
            type="button"
            aria-label="Close social link form"
            disabled={isSaving}
            onClick={onClose}
          >
            ×
          </button>
        </div>

        <form className="admin-social-link-form" onSubmit={handleSubmit}>
          {formError && (
            <p className="admin-product-form-error" role="alert">
              {formError}
            </p>
          )}

          <div className="admin-product-field">
            <label htmlFor="admin-social-link-platform">Platform</label>
            <select
              autoFocus
              id="admin-social-link-platform"
              name="platform"
              value={platform}
              disabled={Boolean(link)}
              aria-invalid={Boolean(fieldErrors.platform)}
              aria-describedby={
                fieldErrors.platform ? 'admin-social-link-platform-error' : undefined
              }
              onChange={(event) => {
                setPlatform(event.target.value as SocialPlatform)
                clearFieldError('platform')
              }}
            >
              {(link ? [link.platform] : availablePlatforms).map((option) => (
                <option key={option} value={option}>
                  {platformLabels[option]}
                </option>
              ))}
            </select>
            {fieldErrors.platform?.[0] && (
              <span
                className="admin-product-field-error"
                id="admin-social-link-platform-error"
              >
                {fieldErrors.platform[0]}
              </span>
            )}
          </div>

          <div className="admin-product-field">
            <label htmlFor="admin-social-link-url">Profile URL</label>
            <input
              id="admin-social-link-url"
              name="url"
              type="url"
              value={url}
              maxLength={2048}
              placeholder="https://www.facebook.com/your-page"
              required
              aria-invalid={Boolean(fieldErrors.url)}
              aria-describedby={fieldErrors.url ? 'admin-social-link-url-error' : undefined}
              onChange={(event) => {
                setUrl(event.target.value)
                clearFieldError('url')
              }}
            />
            {fieldErrors.url?.[0] && (
              <span className="admin-product-field-error" id="admin-social-link-url-error">
                {fieldErrors.url[0]}
              </span>
            )}
          </div>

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
              {isSaving ? 'Saving…' : link ? 'Save changes' : 'Add link'}
            </button>
          </div>
        </form>
      </section>
    </div>
  )
}

function AdminSocialLinksPage() {
  const { token } = useAdminAuth()
  const navigate = useNavigate()
  const [linkState, setLinkState] = useState<LinkState>({ status: 'loading' })
  const [reloadKey, setReloadKey] = useState(0)
  const [formLink, setFormLink] = useState<SocialMediaLink | null | undefined>(undefined)
  const [deleteTarget, setDeleteTarget] = useState<SocialMediaLink | null>(null)
  const [deleteError, setDeleteError] = useState('')
  const [successMessage, setSuccessMessage] = useState('')
  const [isDeleting, setIsDeleting] = useState(false)

  useEffect(() => {
    if (!token) {
      return
    }

    const controller = new AbortController()
    void fetchAdminSocialLinks(token, controller.signal)
      .then((links) => setLinkState({ status: 'loaded', links }))
      .catch((error: unknown) => {
        if (!controller.signal.aborted) {
          setLinkState({
            status: 'error',
            message:
              error instanceof Error ? error.message : 'Social media links could not be loaded.',
          })
        }
      })

    return () => controller.abort()
  }, [reloadKey, token])

  async function saveSocialLink(id: number | null, input: SocialMediaLinkInput) {
    if (!token) {
      throw new Error('Your admin session has expired. Sign in again before saving.')
    }

    const savedLink =
      id === null
        ? await createAdminSocialLink(input, token)
        : await updateAdminSocialLink(id, input, token)

    setLinkState((current) => {
      if (current.status !== 'loaded') {
        return current
      }

      const links =
        id === null
          ? [...current.links, savedLink]
          : current.links.map((link) => (link.id === id ? savedLink : link))

      return {
        status: 'loaded',
        links: links.sort(
          (first, second) =>
            socialPlatforms.indexOf(first.platform) - socialPlatforms.indexOf(second.platform),
        ),
      }
    })
    setSuccessMessage(id === null ? 'Social media link added.' : 'Social media link updated.')
  }

  async function confirmDelete() {
    if (!deleteTarget || !token || isDeleting) {
      return
    }

    setIsDeleting(true)
    setDeleteError('')

    try {
      await deleteAdminSocialLink(deleteTarget.id, token)
      const deletedId = deleteTarget.id
      setLinkState((current) =>
        current.status === 'loaded'
          ? {
              status: 'loaded',
              links: current.links.filter((link) => link.id !== deletedId),
            }
          : current,
      )
      setSuccessMessage('Social media link deleted.')
      setDeleteTarget(null)
    } catch (error) {
      setDeleteError(
        error instanceof Error ? error.message : 'The social media link could not be deleted.',
      )
    } finally {
      setIsDeleting(false)
    }
  }

  if (!token) {
    return (
      <section className="admin-social-links-error" role="alert">
        <h2>Admin session unavailable</h2>
        <p>Sign in again to manage social media links.</p>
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

  const links = linkState.status === 'loaded' ? linkState.links : []
  const unusedPlatforms = socialPlatforms.filter(
    (platform) => !links.some((link) => link.platform === platform),
  )

  return (
    <section className="admin-social-links-page" aria-labelledby="admin-social-links-title">
      <div className="admin-social-links-heading">
        <div>
          <p className="admin-page-eyebrow">TRIMAX AUTO PARTS / WEBSITE</p>
          <h2 id="admin-social-links-title">Social media links</h2>
          <p>Manage the Facebook, Instagram, LinkedIn, and TikTok links shown in the footer.</p>
        </div>
        <button
          className="admin-product-button is-primary"
          type="button"
          disabled={linkState.status !== 'loaded' || unusedPlatforms.length === 0}
          onClick={() => setFormLink(null)}
        >
          <span aria-hidden="true">+</span>
          Add social link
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

      {linkState.status === 'loading' && (
        <div className="admin-social-links-loading" role="status">
          Loading social media links…
        </div>
      )}

      {linkState.status === 'error' && (
        <section className="admin-social-links-error" role="alert">
          <h2>Could not load social media links</h2>
          <p>{linkState.message}</p>
          <button
            className="admin-product-button is-primary"
            type="button"
            onClick={() => {
              setLinkState({ status: 'loading' })
              setReloadKey((key) => key + 1)
            }}
          >
            Retry
          </button>
        </section>
      )}

      {linkState.status === 'loaded' && (
        <div className="admin-social-links-table-card">
          <div className="admin-social-links-table-wrap">
            <table className="admin-social-links-table">
              <thead>
                <tr>
                  <th scope="col">Platform</th>
                  <th scope="col">Profile URL</th>
                  <th scope="col">Status</th>
                  <th scope="col">Actions</th>
                </tr>
              </thead>
              <tbody>
                {socialPlatforms.map((platform) => {
                  const link = links.find((item) => item.platform === platform)

                  return (
                    <tr key={platform}>
                      <td data-label="Platform">{platformLabels[platform]}</td>
                      <td className="admin-social-link-url-cell" data-label="Profile URL">
                        {link ? (
                          <a href={link.url} target="_blank" rel="noreferrer">
                            {link.url}
                          </a>
                        ) : (
                          <span className="admin-social-link-unset">No link added</span>
                        )}
                      </td>
                      <td data-label="Status">
                        <span className={`admin-social-link-status${link ? ' is-set' : ''}`}>
                          {link ? 'Linked' : 'Not linked'}
                        </span>
                      </td>
                      <td data-label="Actions">
                        {link ? (
                          <div className="admin-product-actions">
                            <button
                              type="button"
                              aria-label={`Edit ${platformLabels[platform]} link`}
                              onClick={() => setFormLink(link)}
                            >
                              Edit
                            </button>
                            <button
                              className="is-danger"
                              type="button"
                              aria-label={`Delete ${platformLabels[platform]} link`}
                              onClick={() => {
                                setDeleteError('')
                                setDeleteTarget(link)
                              }}
                            >
                              Delete
                            </button>
                          </div>
                        ) : (
                          <button
                            className="admin-social-link-add"
                            type="button"
                            onClick={() => setFormLink(null)}
                          >
                            Add link
                          </button>
                        )}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {formLink !== undefined && linkState.status === 'loaded' && (
        <SocialLinkFormDialog
          key={formLink?.id ?? 'new'}
          link={formLink}
          availablePlatforms={unusedPlatforms}
          onClose={() => setFormLink(undefined)}
          onSave={saveSocialLink}
        />
      )}

      {deleteTarget && (
        <div className="admin-product-dialog-backdrop">
          <section
            className="admin-product-dialog admin-product-confirm-dialog"
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="admin-social-link-delete-title"
            aria-describedby="admin-social-link-delete-description"
          >
            <div className="admin-product-dialog-header">
              <div>
                <p className="admin-page-eyebrow">CONFIRM ACTION</p>
                <h2 id="admin-social-link-delete-title">Delete social link?</h2>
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
            <p className="admin-product-delete-description" id="admin-social-link-delete-description">
              The {platformLabels[deleteTarget.platform]} link will be removed from the website
              footer. The platform icon will remain visible without a link.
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
                {isDeleting ? 'Deleting…' : 'Delete link'}
              </button>
            </div>
          </section>
        </div>
      )}
    </section>
  )
}

export default AdminSocialLinksPage
