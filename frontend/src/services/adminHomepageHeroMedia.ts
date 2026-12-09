import { apiRequest, apiUpload } from './api'
import type { HomepageHeroMedia } from './homepageHeroMedia'

type HomepageHeroMediaResponse = {
  data: HomepageHeroMedia | null
}

function createHeroMediaForm(file: File, altText: string): FormData {
  const formData = new FormData()
  formData.append('media', file, file.name)
  formData.append('alt_text', altText)
  return formData
}

export async function fetchAdminHomepageHeroMedia(
  token: string,
  signal?: AbortSignal,
): Promise<HomepageHeroMedia | null> {
  const response = await apiRequest<HomepageHeroMediaResponse>(
    'v1/admin/homepage-hero-media',
    { token, signal },
  )

  return response.data
}

export async function createAdminHomepageHeroMedia(
  file: File,
  altText: string,
  token: string,
): Promise<HomepageHeroMedia> {
  const response = await apiUpload<HomepageHeroMediaResponse>(
    'v1/admin/homepage-hero-media',
    createHeroMediaForm(file, altText),
    { token },
  )

  if (!response.data) {
    throw new Error('The homepage hero upload returned no image.')
  }

  return response.data
}

export async function updateAdminHomepageHeroMedia(
  id: number,
  file: File | null,
  altText: string,
  token: string,
): Promise<HomepageHeroMedia> {
  const formData = file
    ? createHeroMediaForm(file, altText)
    : new FormData()

  if (!file) {
    formData.append('alt_text', altText)
  }
  formData.append('_method', 'PATCH')

  const response = await apiUpload<HomepageHeroMediaResponse>(
    `v1/admin/homepage-hero-media/${id}`,
    formData,
    { token },
  )

  if (!response.data) {
    throw new Error('The homepage hero update returned no image.')
  }

  return response.data
}

export async function deleteAdminHomepageHeroMedia(
  id: number,
  token: string,
): Promise<void> {
  await apiRequest<void>(`v1/admin/homepage-hero-media/${id}`, {
    method: 'DELETE',
    token,
  })
}