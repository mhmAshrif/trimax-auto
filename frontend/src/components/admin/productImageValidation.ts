const MAX_FILE_SIZE = 5 * 1024 * 1024
const imageMimeTypes: Record<string, string> = {
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  png: 'image/png',
  webp: 'image/webp',
}

export function validateProductImage(file: File): string | null {
  const extension = file.name.split('.').pop()?.toLowerCase() ?? ''
  const expectedMimeType = imageMimeTypes[extension]

  if (!expectedMimeType) {
    return 'Choose a JPEG, PNG, or WebP image.'
  }

  if (file.type && file.type !== expectedMimeType) {
    return 'The file extension and image type do not match.'
  }

  if (file.size > MAX_FILE_SIZE) {
    return 'Each image must be 5 MB or smaller.'
  }

  return null
}

export function formatImageBytes(bytes: number): string {
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`
}
