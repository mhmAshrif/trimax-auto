import { apiRequest, apiUpload, type ApiUploadProgress } from './api'

export type AdminProductImage = {
  id: number
  path: string
  alt_text: string | null
  is_primary: boolean
  sort_order: number
}

type ImageCollectionResponse = {
  data: AdminProductImage[]
}

type ImageResponse = {
  data: AdminProductImage
}

export async function fetchAdminProductImages(
  productId: number,
  token: string,
  signal: AbortSignal,
): Promise<AdminProductImage[]> {
  const response = await apiRequest<ImageCollectionResponse>(
    `v1/admin/products/${productId}/images`,
    { token, signal },
  )

  if (!Array.isArray(response.data)) {
    throw new Error('The product image API returned an invalid image gallery.')
  }

  return response.data
}

export async function uploadAdminProductImages(
  productId: number,
  files: File[],
  token: string,
  onProgress: (progress: ApiUploadProgress) => void,
  signal?: AbortSignal,
): Promise<AdminProductImage[]> {
  const formData = new FormData()
  files.forEach((file) => formData.append('images[]', file, file.name))

  const response = await apiUpload<ImageCollectionResponse>(
    `v1/admin/products/${productId}/images`,
    formData,
    { token, onProgress, signal },
  )

  if (!Array.isArray(response.data)) {
    throw new Error('The product image upload returned an invalid response.')
  }

  return response.data
}

export async function selectAdminProductPrimaryImage(
  productId: number,
  imageId: number,
  token: string,
): Promise<AdminProductImage> {
  const response = await apiRequest<ImageResponse>(
    `v1/admin/products/${productId}/images/${imageId}/primary`,
    { method: 'PATCH', token },
  )

  return response.data
}

export async function updateAdminProductImageOrder(
  productId: number,
  images: AdminProductImage[],
  token: string,
): Promise<AdminProductImage[]> {
  const response = await apiRequest<ImageCollectionResponse>(
    `v1/admin/products/${productId}/images/order`,
    {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        images: images.map((image, sortOrder) => ({
          id: image.id,
          sort_order: sortOrder,
        })),
      }),
      token,
    },
  )

  return response.data
}

export async function deleteAdminProductImage(
  productId: number,
  imageId: number,
  token: string,
): Promise<void> {
  await apiRequest<void>(
    `v1/admin/products/${productId}/images/${imageId}`,
    { method: 'DELETE', token },
  )
}
