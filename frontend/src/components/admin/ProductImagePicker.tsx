import { useEffect, useState } from 'react'
import { formatImageBytes, validateProductImage } from './productImageValidation'

type ProductImagePickerProps = {
  files: File[]
  disabled: boolean
  onFilesChange: (files: File[]) => void
}

function SelectedImagePreview({
  file,
  index,
  disabled,
  onRemove,
}: {
  file: File
  index: number
  disabled: boolean
  onRemove: () => void
}) {
  const [previewUrl] = useState(() => URL.createObjectURL(file))

  useEffect(() => () => URL.revokeObjectURL(previewUrl), [previewUrl])

  return (
    <div className="admin-image-upload-preview">
      <img src={previewUrl} alt={`Preview of ${file.name}`} />
      <div>
        <span>{file.name}</span>
        <small>{formatImageBytes(file.size)}</small>
      </div>
      <button
        type="button"
        aria-label={`Remove ${file.name}`}
        disabled={disabled}
        onClick={onRemove}
      >
        ×
      </button>
      <span className="sr-only">Selected image {index + 1}</span>
    </div>
  )
}

function ProductImagePicker({
  files,
  disabled,
  onFilesChange,
}: ProductImagePickerProps) {
  const [validationErrors, setValidationErrors] = useState<string[]>([])

  function handleSelection(fileList: FileList | null) {
    if (!fileList) {
      return
    }

    const acceptedFiles: File[] = []
    const nextErrors: string[] = []

    Array.from(fileList).forEach((file) => {
      const error = validateProductImage(file)

      if (error) {
        nextErrors.push(`${file.name}: ${error}`)
      } else {
        acceptedFiles.push(file)
      }
    })

    if (acceptedFiles.length > 0) {
      onFilesChange([...files, ...acceptedFiles])
    }
    setValidationErrors(nextErrors)
  }

  return (
    <section
      className="admin-image-upload admin-product-image-picker"
      aria-labelledby="admin-product-image-picker-title"
    >
      <div className="admin-image-upload-heading">
        <div>
          <p className="admin-page-eyebrow">PRODUCT MEDIA</p>
          <h3 id="admin-product-image-picker-title">Product images</h3>
        </div>
        <span>JPEG · PNG · WEBP / MAX 5 MB EACH</span>
      </div>

      <label className="admin-image-file-picker">
        <input
          type="file"
          accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
          multiple
          disabled={disabled}
          onChange={(event) => {
            handleSelection(event.currentTarget.files)
            event.currentTarget.value = ''
          }}
        />
        <span className="admin-image-file-picker-mark" aria-hidden="true">+</span>
        <span>
          <strong>Choose images</strong>
          <small>Select multiple images to preview before saving.</small>
        </span>
      </label>

      {validationErrors.length > 0 && (
        <ul className="admin-image-validation-errors" role="alert">
          {validationErrors.map((message, index) => (
            <li key={`${index}-${message}`}>{message}</li>
          ))}
        </ul>
      )}

      {files.length > 0 && (
        <div className="admin-image-upload-previews">
          {files.map((file, index) => (
            <SelectedImagePreview
              file={file}
              index={index}
              key={`${file.name}-${file.lastModified}-${index}`}
              disabled={disabled}
              onRemove={() =>
                onFilesChange(files.filter((_, fileIndex) => fileIndex !== index))
              }
            />
          ))}
        </div>
      )}
    </section>
  )
}

export default ProductImagePicker
