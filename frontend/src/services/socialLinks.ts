import { apiRequest } from './api'

export const socialPlatforms = ['facebook', 'instagram', 'linkedin', 'tiktok'] as const

export type SocialPlatform = (typeof socialPlatforms)[number]

export type SocialMediaLink = {
  id: number
  platform: SocialPlatform
  url: string
}

export type SocialMediaLinkInput = {
  platform: SocialPlatform
  url: string
}

type ResourceCollectionResponse<T> = {
  data: T[]
}

type ResourceResponse<T> = {
  data: T
}

export async function fetchPublicSocialLinks(signal?: AbortSignal): Promise<SocialMediaLink[]> {
  const response = await apiRequest<ResourceCollectionResponse<SocialMediaLink>>(
    'v1/social-links',
    { signal },
  )

  if (!Array.isArray(response.data)) {
    throw new Error('The social links API returned invalid data.')
  }

  return response.data
}

export async function fetchAdminSocialLinks(
  token: string,
  signal: AbortSignal,
): Promise<SocialMediaLink[]> {
  const response = await apiRequest<ResourceCollectionResponse<SocialMediaLink>>(
    'v1/admin/social-links',
    { token, signal },
  )

  if (!Array.isArray(response.data)) {
    throw new Error('The admin social links API returned invalid data.')
  }

  return response.data
}

export async function createAdminSocialLink(
  input: SocialMediaLinkInput,
  token: string,
): Promise<SocialMediaLink> {
  const response = await apiRequest<ResourceResponse<SocialMediaLink>>(
    'v1/admin/social-links',
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(input),
      token,
    },
  )

  return response.data
}

export async function updateAdminSocialLink(
  id: number,
  input: SocialMediaLinkInput,
  token: string,
): Promise<SocialMediaLink> {
  const response = await apiRequest<ResourceResponse<SocialMediaLink>>(
    `v1/admin/social-links/${id}`,
    {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(input),
      token,
    },
  )

  return response.data
}

export async function deleteAdminSocialLink(id: number, token: string): Promise<void> {
  await apiRequest<void>(`v1/admin/social-links/${id}`, {
    method: 'DELETE',
    token,
  })
}
