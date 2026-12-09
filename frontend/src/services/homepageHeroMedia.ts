import { apiRequest } from './api'

export type HomepageHeroMedia = {
  id: number
  path: string
  media_type: string
  alt_text: string | null
}

type HomepageHeroMediaResponse = {
  data: HomepageHeroMedia | null
}

export async function fetchHomepageHeroMedia(
  signal?: AbortSignal,
): Promise<HomepageHeroMedia | null> {
  const response = await apiRequest<HomepageHeroMediaResponse>(
    'v1/homepage-hero-media',
    { signal },
  )

  if (
    response.data !== null &&
    (typeof response.data !== 'object' ||
      typeof response.data.path !== 'string' ||
      typeof response.data.media_type !== 'string' ||
      typeof response.data.id !== 'number')
  ) {
    throw new Error('The homepage hero API returned invalid media.')
  }

  return response.data
}