import { useEffect, useRef, useState, type FormEvent } from 'react'
import { ApiRequestError, apiAssetUrl } from '../services/api'
import {
  createAdminHomepageHeroMedia,
  deleteAdminHomepageHeroMedia,
  fetchAdminHomepageHeroMedia,
  updateAdminHomepageHeroMedia,
} from '../services/adminHomepageHeroMedia'
import type { HomepageHeroMedia } from '../services/homepageHeroMedia'
import { useAdminAuth } from '../auth/useAdminAuth'
import { formatImageBytes } from '../components/admin/productImageValidation'

const MAX_HERO_MEDIA_SIZE = 50 * 1024 * 1024

function isVideoFile(file: File): boolean {
  return (
    file.type.startsWith('video/') ||
    /\.(avi|m4v|mkv|mov|mp4|mpeg|mpg|ogv|webm)$/i.test(file.name)
  )
}

function validateHeroMedia(file: File): string | null {
  if (
    file.type &&
    !file.type.startsWith('image/') &&
    !file.type.startsWith('video/')
  ) {
    return 'Choose an image or video file.'
  }

  if (file.size > MAX_HERO_MEDIA_SIZE) {
    return 'The image or video must be 50 MB or smaller.'
  }

  return null
}

type HeroMediaState =
  | { status: 'loading' }
  | { status: 'error'; message: string }
  | { status: 'loaded'; media: HomepageHeroMedia | null }

function AdminHomepageHeroMediaPage() {
  const { token } = useAdminAuth()
  const [mediaState, setMediaState] = useState<HeroMediaState>({ status: 'loading' })
  const [selectedFile, setSelectedFile] = useState<File | null>(null)
  const [previewUrl, setPreviewUrl] = useState('')
  const previewUrlRef = useRef<string | null>(null)
  const [altText, setAltText] = useState('')
  const [fileError, setFileError] = useState('')
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({})
  const [formError, setFormError] = useState('')
  const [successMessage, setSuccessMessage] = useState('')
  const [reloadKey, setReloadKey] = useState(0)
  const [isSaving, setIsSaving] = useState(false)
  const [isDeleting, setIsDeleting] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState(false)

  useEffect(
    () => () => {
      if (previewUrlRef.current) {
        URL.revokeObjectURL(previewUrlRef.current)
      }
    },
    [],
  )

  useEffect(() => {
    if (!token) {
      return
    }

    const controller = new AbortController()
    void fetchAdminHomepageHeroMedia(token, controller.signal)
      .then((media) => {
        setMediaState({ status: 'loaded', media })
        setAltText(media?.alt_text ?? '')
      })
      .catch((error: unknown) => {
        if (!controller.signal.aborted) {
          setMediaState({
            status: 'error',
            message:
              error instanceof Error
                ? error.message
                : 'The homepage hero media could not be loaded.',
          })
        }
      })

    return () => controller.abort()
  }, [reloadKey, token])

  function retryLoading() {
    setMediaState({ status: 'loading' })
    setReloadKey((key) => key + 1)
  }

  function handleFileChange(file: File | undefined) {
    if (previewUrlRef.current) {
      URL.revokeObjectURL(previewUrlRef.current)
      previewUrlRef.current = null
    }
    setSelectedFile(null)
    setPreviewUrl('')
    setFileError('')
    setFormError('')
    setSuccessMessage('')

    if (!file) {
      return
    }

    const validationError = validateHeroMedia(file)
    if (validationError) {
      setFileError(validationError)
      return
    }

    const url = URL.createObjectURL(file)
    previewUrlRef.current = url
    setPreviewUrl(url)
    setSelectedFile(file)
  }

  function clearSelectedFile() {
    if (previewUrlRef.current) {
      URL.revokeObjectURL(previewUrlRef.current)
      previewUrlRef.current = null
    }
    setPreviewUrl('')
    setSelectedFile(null)
  }

  async function handleSave(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!token || mediaState.status !== 'loaded' || isSaving) {
      return
    }
    if (!mediaState.media && !selectedFile) {
      setFileError('Choose an image or video to create the homepage hero media.')
      return
    }

    setIsSaving(true)
    setFormError('')
    setFieldErrors({})
    setSuccessMessage('')

    try {
      const savedMedia = mediaState.media
        ? await updateAdminHomepageHeroMedia(
            mediaState.media.id,
            selectedFile,
            altText.trim(),
            token,
          )
        : await createAdminHomepageHeroMedia(
            selectedFile,
            altText.trim(),
            token,
          )

      setMediaState({ status: 'loaded', media: savedMedia })
      clearSelectedFile()
      setAltText(savedMedia.alt_text ?? '')
      setSuccessMessage(
        mediaState.media
          ? 'Homepage hero media updated successfully.'
          : 'Homepage hero media created successfully.',
      )
    } catch (error) {
      if (error instanceof ApiRequestError) {
        setFieldErrors(error.errors)
        setFormError(error.message)
      } else {
        setFormError(
          error instanceof Error
            ? error.message
            : 'The homepage hero media could not be saved.',
        )
      }
    } finally {
      setIsSaving(false)
    }
  }

  async function handleDelete() {
    if (
      !token ||
      mediaState.status !== 'loaded' ||
      !mediaState.media ||
      isDeleting
    ) {
      return
    }

    setIsDeleting(true)
    setFormError('')

    try {
      await deleteAdminHomepageHeroMedia(mediaState.media.id, token)
      setMediaState({ status: 'loaded', media: null })
      clearSelectedFile()
      setAltText('')
      setConfirmDelete(false)
      setSuccessMessage('Homepage hero media deleted successfully.')
    } catch (error) {
      setFormError(
        error instanceof Error
          ? error.message
          : 'The homepage hero media could not be deleted.',
      )
    } finally {
      setIsDeleting(false)
    }
  }

  const currentMedia = mediaState.status === 'loaded' ? mediaState.media : null
  const displayedMedia = previewUrl || (currentMedia ? apiAssetUrl(currentMedia.path) : '')

  return (
    <section className="admin-homepage-hero" aria-labelledby="admin-homepage-hero-title">
      <header className="admin-homepage-hero-heading">
        <div>
          <p className="admin-page-eyebrow">TRIMAX AUTO PARTS / HOMEPAGE</p>
          <h2 id="admin-homepage-hero-title">Hero media</h2>
          <p>Upload, replace, or remove the image or video shown in the homepage hero.</p>
        </div>
      </header>

      {successMessage && (
        <p className="admin-homepage-hero-notice is-success" role="status">
          {successMessage}
        </p>
      )}

      {mediaState.status === 'loading' && (
        <div className="admin-homepage-hero-state" role="status">
          Loading homepage hero media…
        </div>
      )}

      {mediaState.status === 'error' && (
        <div className="admin-homepage-hero-state is-error" role="alert">
          <p>{mediaState.message}</p>
          <button type="button" onClick={retryLoading}>Retry</button>
        </div>
      )}

      {mediaState.status === 'loaded' && (
        <div className="admin-homepage-hero-card">
          <div className="admin-homepage-hero-preview">
            {displayedMedia ? (
              selectedFile ? (
                isVideoFile(selectedFile) ? (
                  <video src={displayedMedia} controls muted playsInline />
                ) : (
                  <img src={displayedMedia} alt={altText || 'Homepage hero preview'} />
                )
              ) : currentMedia?.media_type.startsWith('video/') ? (
                <video src={displayedMedia} controls muted playsInline />
              ) : (
                <img src={displayedMedia} alt={altText || 'Homepage hero preview'} />
              )
            ) : (
              <div className="admin-homepage-hero-empty">
                <span aria-hidden="true">+</span>
                <p>No custom hero media is set. The current built-in image will remain visible.</p>
              </div>
            )}
          </div>

          <form className="admin-homepage-hero-form" onSubmit={handleSave}>
            <div className="admin-homepage-hero-form-heading">
              <div>
                <p className="admin-page-eyebrow">HOMEPAGE MEDIA</p>
                <h3>{currentMedia ? 'Update hero media' : 'Add hero media'}</h3>
              </div>
              <span>IMAGE · VIDEO / MAX 50 MB</span>
            </div>

            <label className="admin-homepage-hero-file">
              <span>{currentMedia ? 'Replace media' : 'Choose image or video'}</span>
              <input
                type="file"
                accept="image/*,video/*"
                disabled={isSaving}
                onChange={(event) => {
                  handleFileChange(event.currentTarget.files?.[0])
                  event.currentTarget.value = ''
                }}
              />
            </label>
            {selectedFile && (
              <p className="admin-homepage-hero-file-info">
                {selectedFile.name} · {formatImageBytes(selectedFile.size)}
                <button type="button" onClick={clearSelectedFile}>
                  Clear selection
                </button>
              </p>
            )}
            {(fileError || fieldErrors.media?.[0]) && (
              <p className="admin-homepage-hero-field-error" role="alert">
                {fileError || fieldErrors.media?.[0]}
              </p>
            )}

            <label className="admin-homepage-hero-alt">
              <span>Alternative text or description <small>(optional)</small></span>
              <input
                type="text"
                maxLength={255}
                value={altText}
                disabled={isSaving}
                placeholder="Describe the hero image or video for screen readers"
                onChange={(event) => setAltText(event.target.value)}
              />
            </label>
            {fieldErrors.alt_text?.[0] && (
              <p className="admin-homepage-hero-field-error" role="alert">
                {fieldErrors.alt_text[0]}
              </p>
            )}
            {formError && (
              <p className="admin-homepage-hero-field-error" role="alert">
                {formError}
              </p>
            )}

            <div className="admin-homepage-hero-actions">
              <button
                className="admin-product-button is-primary"
                type="submit"
                disabled={isSaving || isDeleting}
              >
                {isSaving ? 'Saving…' : currentMedia ? 'Save changes' : 'Upload hero media'}
              </button>
              {currentMedia && (
                <button
                  className="admin-product-button is-danger"
                  type="button"
                  disabled={isSaving || isDeleting}
                  onClick={() => setConfirmDelete(true)}
                >
                  Remove media
                </button>
              )}
            </div>
          </form>
        </div>
      )}

      {confirmDelete && currentMedia && (
        <div className="admin-product-dialog-backdrop">
          <section
            className="admin-product-dialog admin-product-confirm-dialog"
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="admin-homepage-hero-delete-title"
          >
            <div className="admin-product-dialog-header">
              <div>
                <p className="admin-page-eyebrow">CONFIRM ACTION</p>
                <h2 id="admin-homepage-hero-delete-title">Remove hero media?</h2>
              </div>
              <button
                className="admin-product-dialog-close"
                type="button"
                aria-label="Close confirmation"
                disabled={isDeleting}
                onClick={() => setConfirmDelete(false)}
              >
                ×
              </button>
            </div>
            <p className="admin-product-delete-description">
              The uploaded media will be permanently deleted. The homepage will use its built-in fallback.
            </p>
            {formError && (
              <p className="admin-product-form-error" role="alert">
                {formError}
              </p>
            )}
            <div className="admin-product-dialog-actions">
              <button
                className="admin-product-button is-secondary"
                type="button"
                disabled={isDeleting}
                onClick={() => setConfirmDelete(false)}
              >
                Cancel
              </button>
              <button
                className="admin-product-button is-danger"
                type="button"
                disabled={isDeleting}
                onClick={handleDelete}
              >
                {isDeleting ? 'Removing…' : 'Remove media'}
              </button>
            </div>
          </section>
        </div>
      )}
    </section>
  )
}

export default AdminHomepageHeroMediaPage