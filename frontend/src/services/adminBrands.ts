import { apiRequest } from './api'

export type AdminBrand = {
  id: number
  name: string
  slug: string
  description: string | null
  is_active: boolean
  products_count: number
}

export type AdminBrandInput = {
  name: string
  slug: string
  description: string | null
  is_active: boolean
}

type PaginatedResponse<T> = {
  data: T[]
  meta: {
    total: number
    last_page: number
  }
}

type ResourceResponse<T> = {
  data: T
}

const PAGE_SIZE = 100
const PAGE_BATCH_SIZE = 4

async function fetchPage(
  page: number,
  token: string,
  signal: AbortSignal,
): Promise<PaginatedResponse<AdminBrand>> {
  const query = new URLSearchParams({
    per_page: String(PAGE_SIZE),
    page: String(page),
  })
  const response = await apiRequest<PaginatedResponse<AdminBrand>>(
    `v1/admin/brands?${query.toString()}`,
    { token, signal },
  )

  if (
    !Array.isArray(response.data) ||
    !Number.isSafeInteger(response.meta?.total) ||
    response.meta.total < 0 ||
    !Number.isSafeInteger(response.meta?.last_page) ||
    response.meta.last_page < 1
  ) {
    throw new Error('The admin brands API returned invalid pagination data.')
  }

  return response
}

export async function fetchAdminBrands(
  token: string,
  signal: AbortSignal,
): Promise<AdminBrand[]> {
  const firstPage = await fetchPage(1, token, signal)
  const brands = [...firstPage.data]

  for (
    let firstBatchPage = 2;
    firstBatchPage <= firstPage.meta.last_page;
    firstBatchPage += PAGE_BATCH_SIZE
  ) {
    const pageNumbers = Array.from(
      { length: Math.min(PAGE_BATCH_SIZE, firstPage.meta.last_page - firstBatchPage + 1) },
      (_, index) => firstBatchPage + index,
    )
    const pages = await Promise.all(
      pageNumbers.map((page) => fetchPage(page, token, signal)),
    )

    for (const page of pages) {
      if (
        page.meta.total !== firstPage.meta.total ||
        page.meta.last_page !== firstPage.meta.last_page
      ) {
        throw new Error('The brand catalogue changed while loading. Retry to refresh.')
      }

      brands.push(...page.data)
    }
  }

  return brands
}

export async function createAdminBrand(
  input: AdminBrandInput,
  token: string,
): Promise<AdminBrand> {
  const response = await apiRequest<ResourceResponse<AdminBrand>>('v1/admin/brands', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
    token,
  })

  return response.data
}

export async function updateAdminBrand(
  id: number,
  input: AdminBrandInput,
  token: string,
): Promise<AdminBrand> {
  const response = await apiRequest<ResourceResponse<AdminBrand>>(
    `v1/admin/brands/${id}`,
    {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(input),
      token,
    },
  )

  return response.data
}

export async function deleteAdminBrand(id: number, token: string): Promise<void> {
  await apiRequest<void>(`v1/admin/brands/${id}`, {
    method: 'DELETE',
    token,
  })
}
