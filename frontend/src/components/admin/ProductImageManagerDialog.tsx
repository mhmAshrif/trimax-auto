import { useEffect, useRef, useState } from 'react'
import { ApiRequestError, apiAssetUrl, type ApiUploadProgress } from '../../services/api'
import { formatImageBytes, validateProductImage } from './productImageValidation'
import {
  deleteAdminProductImage,
  fetchAdminProductImages,
  selectAdminProductPrimaryImage,
  updateAdminProductImageOrder,
  uploadAdminProductImages,
  type AdminProductImage,
} from '../../services/adminProductImages'

type GalleryState =
  | { status: 'loading' }
  | { status: 'error'; message: string }
  | { status: 'loaded'; images: AdminProductImage[] }

type SelectedImage = {
  file: File
  previewUrl: string
}

type ProductImageManagerDialogProps = {
  productId: number
  productName: string
  token: string
  onClose: () => void
}

function ProductImageCard({
  image,
  index,
  imageCount,
  isBusy,
  onSetPrimary,
  onMove,
  onDelete,
}: {
  image: AdminProductImage
  index: number
  imageCount: number
  isBusy: boolean
  onSetPrimary: (image: AdminProductImage) => void
  onMove: (fromIndex: number, offset: -1 | 1) => void
  onDelete: (image: AdminProductImage) => void
}) {
  const [hasLoadError, setHasLoadError] = useState(false)

  return (
    <article className="admin-image-card">
      <div className="admin-image-card-preview">
        {!hasLoadError ? (
          <img
            src={apiAssetUrl(image.path)}
            alt={image.alt_text || 'Product image'}
            loading="lazy"
            onError={() => setHasLoadError(true)}
          />
        ) : (
          <div className="admin-image-preview-unavailable" role="img" aria-label="Image preview unavailable">
            Preview unavailable
          </div>
        )}
        {image.is_primary && <span className="admin-image-primary-badge">PRIMARY</span>}
      </div>

      <div className="admin-image-card-info">
        <span className="admin-image-order">IMAGE {String(index + 1).padStart(2, '0')}</span>
        <span className="admin-image-alt">{image.alt_text || 'No alt text'}</span>
      </div>

      <div className="admin-image-card-actions">
        <button
          type="button"
          disabled={isBusy || index === 0}
          aria-label={`Move image ${index + 1} earlier`}
          onClick={() => onMove(index, -1)}
        >
          ↑
        </button>
        <button
          type="button"
          disabled={isBusy || index === imageCount - 1}
          aria-label={`Move image ${index + 1} later`}
          onClick={() => onMove(index, 1)}
        >
          ↓
        </button>
        <button
          type="button"
          className="admin-image-action-primary"
          disabled={isBusy || image.is_primary}
          onClick={() => onSetPrimary(image)}
        >
          {image.is_primary ? 'Primary' : 'Set primary'}
        </button>
        <button
          type="button"
          className="admin-image-action-delete"
          disabled={isBusy}
          onClick={() => onDelete(image)}
        >
          Delete
        </button>
      </div>
    </article>
  )
}

function ProductImageManagerDialog({
  productId,
  productName,
  token,
  onClose,
}: ProductImageManagerDialogProps) {
  const [galleryState, setGalleryState] = useState<GalleryState>({ status: 'loading' })
  const [reloadKey, setReloadKey] = useState(0)
  const [selectedImages, setSelectedImages] = useState<SelectedImage[]>([])
  const [selectionErrors, setSelectionErrors] = useState<string[]>([])
  const [uploadError, setUploadError] = useState('')
  const [operationError, setOperationError] = useState('')
  const [successMessage, setSuccessMessage] = useState('')
  const [uploadProgress, setUploadProgress] = useState<ApiUploadProgress | null>(null)
  const [isUploading, setIsUploading] = useState(false)
  const [busyImageId, setBusyImageId] = useState<number | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<AdminProductImage | null>(null)
  const previewUrls = useRef(new Set<string>())
  const uploadController = useRef<AbortController | null>(null)

  useEffect(() => {
    const controller = new AbortController()

    void fetchAdminProductImages(productId, token, controller.signal)
      .then((images) => setGalleryState({ status: 'loaded', images }))
      .catch((error: unknown) => {
        if (controller.signal.aborted) {
          return
        }

        setGalleryState({
          status: 'error',
          message: error instanceof Error ? error.message : 'The image gallery could not be loaded.',
        })
      })

    return () => controller.abort()
  }, [productId, reloadKey, token])

  useEffect(
    () => () => {
      uploadController.current?.abort()
      previewUrls.current.forEach((url) => URL.revokeObjectURL(url))
      previewUrls.current.clear()
    },
    [],
  )

  function revokePreview(url: string) {
    URL.revokeObjectURL(url)
    previewUrls.current.delete(url)
  }

  function handleFileSelection(files: FileList | null) {
    if (!files) {
      return
    }

    const nextSelection: SelectedImage[] = []
    const nextErrors: string[] = []

    Array.from(files).forEach((file) => {
      const validationError = validateProductImage(file)

      if (validationError) {
        nextErrors.push(`${file.name}: ${validationError}`)
        return
      }

      const previewUrl = URL.createObjectURL(file)
      previewUrls.current.add(previewUrl)
      nextSelection.push({ file, previewUrl })
    })

    selectedImages.forEach(({ previewUrl }) => revokePreview(previewUrl))
    setSelectedImages(nextSelection)
    setSelectionErrors(nextErrors)
    setUploadError('')
    setSuccessMessage('')
  }

  function removeSelectedImage(index: number) {
    const image = selectedImages[index]

    if (image) {
      revokePreview(image.previewUrl)
    }

    setSelectedImages((current) => current.filter((_, itemIndex) => itemIndex !== index))
  }

  function retryGallery() {
    setGalleryState({ status: 'loading' })
    setReloadKey((key) => key + 1)
  }

  async function handleUpload() {
    if (selectedImages.length === 0 || isUploading) {
      return
    }

    setIsUploading(true)
    setUploadProgress({ loaded: 0, total: null, percent: null })
    setUploadError('')
    setOperationError('')
    setSuccessMessage('')
    const controller = new AbortController()
    uploadController.current = controller

    try {
      const createdImages = await uploadAdminProductImages(
        productId,
        selectedImages.map(({ file }) => file),
        token,
        setUploadProgress,
        controller.signal,
      )

      selectedImages.forEach(({ previewUrl }) => revokePreview(previewUrl))
      setSelectedImages([])
      setSelectionErrors([])
      setGalleryState((current) => {
        if (current.status !== 'loaded') {
          return current
        }

        return {
          status: 'loaded',
          images: [...current.images, ...createdImages].sort(
            (first, second) =>
              first.sort_order - second.sort_order || first.id - second.id,
          ),
        }
      })
      setSuccessMessage(
        `${createdImages.length} ${createdImages.length === 1 ? 'image' : 'images'} uploaded successfully.`,
      )
      setReloadKey((key) => key + 1)
    } catch (error) {
      if (error instanceof ApiRequestError) {
        const messages = Object.values(error.errors).flat()
        setUploadError(messages.length > 0 ? messages.join(' ') : error.message)
      } else {
        setUploadError(
          error instanceof Error ? error.message : 'The images could not be uploaded.',
        )
      }
    } finally {
      uploadController.current = null
      setIsUploading(false)
      setUploadProgress(null)
    }
  }

  async function handleSetPrimary(image: AdminProductImage) {
    if (busyImageId !== null) {
      return
    }

    setBusyImageId(image.id)
    setOperationError('')
    setSuccessMessage('')

    try {
      await selectAdminProductPrimaryImage(productId, image.id, token)
      setSuccessMessage('Primary image updated.')
      setGalleryState({ status: 'loading' })
      setReloadKey((key) => key + 1)
    } catch (error) {
      setOperationError(
        error instanceof Error ? error.message : 'The primary image could not be updated.',
      )
    } finally {
      setBusyImageId(null)
    }
  }

  async function handleMoveImage(fromIndex: number, offset: -1 | 1) {
    if (galleryState.status !== 'loaded' || busyImageId !== null) {
      return
    }

    const toIndex = fromIndex + offset

    if (toIndex < 0 || toIndex >= galleryState.images.length) {
      return
    }

    const reorderedImages = [...galleryState.images]
    ;[reorderedImages[fromIndex], reorderedImages[toIndex]] = [
      reorderedImages[toIndex],
      reorderedImages[fromIndex],
    ]

    setBusyImageId(reorderedImages[fromIndex].id)
    setOperationError('')
    setSuccessMessage('')

    try {
      const updatedImages = await updateAdminProductImageOrder(
        productId,
        reorderedImages,
        token,
      )
      setGalleryState({ status: 'loaded', images: updatedImages })
      setSuccessMessage('Image display order updated.')
    } catch (error) {
      setOperationError(
        error instanceof Error ? error.message : 'The image order could not be updated.',
      )
    } finally {
      setBusyImageId(null)
    }
  }

  async function confirmDeleteImage() {
    if (!deleteTarget || busyImageId !== null) {
      return
    }

    setBusyImageId(deleteTarget.id)
    setOperationError('')
    setSuccessMessage('')

    try {
      await deleteAdminProductImage(productId, deleteTarget.id, token)
      setDeleteTarget(null)
      setSuccessMessage('Image deleted successfully.')
      setGalleryState({ status: 'loading' })
      setReloadKey((key) => key + 1)
    } catch (error) {
      setOperationError(
        error instanceof Error ? error.message : 'The image could not be deleted.',
      )
    } finally {
      setBusyImageId(null)
    }
  }

  return (
    <div className="admin-product-dialog-backdrop admin-image-dialog-backdrop">
      <section
        className="admin-product-dialog admin-image-manager-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="admin-image-manager-title"
      >
        <div className="admin-product-dialog-header">
          <div>
            <p className="admin-page-eyebrow">PRODUCT MEDIA / {productId}</p>
            <h2 id="admin-image-manager-title">Images · {productName}</h2>
          </div>
          <button
            className="admin-product-dialog-close"
            type="button"
            aria-label="Close image manager"
            disabled={isUploading || busyImageId !== null}
            onClick={onClose}
          >
            ×
          </button>
        </div>

        {successMessage && (
          <p className="admin-image-notice is-success" role="status">
            {successMessage}
          </p>
        )}
        {operationError && (
          <p className="admin-image-notice is-error" role="alert">
            {operationError}
          </p>
        )}

        <section className="admin-image-upload" aria-labelledby="admin-image-upload-title">
          <div className="admin-image-upload-heading">
            <div>
              <p className="admin-page-eyebrow">UPLOAD FILES</p>
              <h3 id="admin-image-upload-title">Add product images</h3>
            </div>
            <span>JPEG · PNG · WEBP / MAX 5 MB EACH</span>
          </div>

          <label className="admin-image-file-picker">
            <input
              type="file"
              accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
              multiple
              disabled={isUploading}
              onChange={(event) => {
                handleFileSelection(event.currentTarget.files)
                event.currentTarget.value = ''
              }}
            />
            <span className="admin-image-file-picker-mark" aria-hidden="true">
              +
            </span>
            <span>
              <strong>Choose images</strong>
              <small>Select one or more files to preview before upload.</small>
            </span>
          </label>

          {selectionErrors.length > 0 && (
            <ul className="admin-image-validation-errors" role="alert">
              {selectionErrors.map((message, index) => (
                <li key={`${index}-${message}`}>{message}</li>
              ))}
            </ul>
          )}
          {uploadError && (
            <p className="admin-image-notice is-error" role="alert">
              {uploadError}
            </p>
          )}

          {selectedImages.length > 0 && (
            <div className="admin-image-upload-previews">
              {selectedImages.map((selection, index) => (
                <div className="admin-image-upload-preview" key={selection.previewUrl}>
                  <img src={selection.previewUrl} alt={`Preview of ${selection.file.name}`} />
                  <div>
                    <span>{selection.file.name}</span>
                    <small>{formatImageBytes(selection.file.size)}</small>
                  </div>
                  <button
                    type="button"
                    aria-label={`Remove ${selection.file.name}`}
                    disabled={isUploading}
                    onClick={() => removeSelectedImage(index)}
                  >
                    ×
                  </button>
                </div>
              ))}
            </div>
          )}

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
                aria-label="Image upload progress"
              />
            </div>
          )}

          <button
            className="admin-product-button is-primary admin-image-upload-button"
            type="button"
            disabled={selectedImages.length === 0 || isUploading}
            onClick={handleUpload}
          >
            {isUploading ? 'Uploading…' : `Upload ${selectedImages.length || ''} ${selectedImages.length === 1 ? 'image' : 'images'}`}
          </button>
        </section>

        <section className="admin-image-gallery" aria-labelledby="admin-image-gallery-title">
          <div className="admin-image-gallery-heading">
            <div>
              <p className="admin-page-eyebrow">IMAGE LIBRARY</p>
              <h3 id="admin-image-gallery-title">Uploaded images</h3>
            </div>
            {galleryState.status === 'loaded' && (
              <span>{galleryState.images.length} total</span>
            )}
          </div>

          {galleryState.status === 'loading' && (
            <div className="admin-image-gallery-loading" role="status">
              Loading image gallery…
            </div>
          )}
          {galleryState.status === 'error' && (
            <div className="admin-image-gallery-error" role="alert">
              <p>{galleryState.message}</p>
              <button type="button" onClick={retryGallery}>
                Retry
              </button>
            </div>
          )}
          {galleryState.status === 'loaded' && galleryState.images.length === 0 && (
            <div className="admin-image-gallery-empty">
              <span aria-hidden="true">—</span>
              <p>No images uploaded for this product.</p>
            </div>
          )}
          {galleryState.status === 'loaded' && galleryState.images.length > 0 && (
            <div className="admin-image-gallery-grid">
              {galleryState.images.map((image, index) => (
                <ProductImageCard
                  key={image.id}
                  image={image}
                  index={index}
                  imageCount={galleryState.images.length}
                  isBusy={busyImageId !== null}
                  onSetPrimary={handleSetPrimary}
                  onMove={handleMoveImage}
                  onDelete={setDeleteTarget}
                />
              ))}
            </div>
          )}
        </section>

        {deleteTarget && (
          <div className="admin-product-dialog-backdrop admin-image-delete-backdrop">
            <section
              className="admin-product-dialog admin-product-confirm-dialog"
              role="alertdialog"
              aria-modal="true"
              aria-labelledby="admin-image-delete-title"
              aria-describedby="admin-image-delete-description"
            >
              <div className="admin-product-dialog-header">
                <div>
                  <p className="admin-page-eyebrow">CONFIRM ACTION</p>
                  <h2 id="admin-image-delete-title">Delete image?</h2>
                </div>
                <button
                  className="admin-product-dialog-close"
                  type="button"
                  aria-label="Close confirmation"
                  disabled={busyImageId !== null}
                  onClick={() => setDeleteTarget(null)}
                >
                  ×
                </button>
              </div>
              <p className="admin-product-delete-description" id="admin-image-delete-description">
                This image file will be permanently deleted. If it is the primary image, the
                first remaining image will become primary.
              </p>
              {operationError && (
                <p className="admin-product-form-error" role="alert">
                  {operationError}
                </p>
              )}
              <div className="admin-product-dialog-actions">
                <button
                  className="admin-product-button is-secondary"
                  type="button"
                  disabled={busyImageId !== null}
                  onClick={() => setDeleteTarget(null)}
                >
                  Cancel
                </button>
                <button
                  className="admin-product-button is-danger"
                  type="button"
                  disabled={busyImageId !== null}
                  onClick={confirmDeleteImage}
                >
                  {busyImageId !== null ? 'Deleting…' : 'Delete image'}
                </button>
              </div>
            </section>
          </div>
        )}
      </section>
    </div>
  )
}

export default ProductImageManagerDialog
