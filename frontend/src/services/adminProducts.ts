import { apiRequest } from './api'

export type AdminCatalogItem = {
  id: number
  name: string
  is_active?: boolean
}

export type AdminProduct = {
  id: number
  brand_id: number | null
  brand_ids: number[]
  category_id: number | null
  name: string
  slug: string
  sku: string | null
  description: string | null
  price: string | null
  stock_quantity: number | null
  is_active: boolean
  is_featured: boolean
  brand: AdminCatalogItem | null
  brands: AdminCatalogItem[]
  category: AdminCatalogItem | null
}

export type AdminProductInput = {
  brand_ids: number[]
  category_id: number | null
  name: string | null
  slug: string | null
  sku: string | null
  description: string | null
  price: number | null
  stock_quantity: number | null
  is_active: boolean
  is_featured: boolean
}

export type AdminProductCatalog = {
  products: AdminProduct[]
  brands: AdminCatalogItem[]
  categories: AdminCatalogItem[]
}

type PaginationMeta = {
  total: number
  last_page: number
}

type PaginatedResponse<T> = {
  data: T[]
  meta: PaginationMeta
}

type ResourceResponse<T> = {
  data: T
}

const PAGE_SIZE = 100
const PAGE_BATCH_SIZE = 4

async function fetchPage<T>(
  endpoint: string,
  page: number,
  token: string,
  signal: AbortSignal,
): Promise<PaginatedResponse<T>> {
  const query = new URLSearchParams({
    per_page: String(PAGE_SIZE),
    page: String(page),
  })
  const response = await apiRequest<PaginatedResponse<T>>(
    `v1/admin/${endpoint}?${query.toString()}`,
    { token, signal },
  )

  if (
    !Array.isArray(response.data) ||
    !Number.isSafeInteger(response.meta?.total) ||
    response.meta.total < 0 ||
    !Number.isSafeInteger(response.meta?.last_page) ||
    response.meta.last_page < 1
  ) {
    throw new Error(`The admin ${endpoint} API returned invalid pagination data.`)
  }

  return response
}

async function fetchAllPages<T>(
  endpoint: string,
  token: string,
  signal: AbortSignal,
): Promise<T[]> {
  const firstPage = await fetchPage<T>(endpoint, 1, token, signal)
  const items = [...firstPage.data]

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
      pageNumbers.map((page) => fetchPage<T>(endpoint, page, token, signal)),
    )

    for (const page of pages) {
      if (
        page.meta.total !== firstPage.meta.total ||
        page.meta.last_page !== firstPage.meta.last_page
      ) {
        throw new Error(`The ${endpoint} catalogue changed while loading. Retry to refresh.`)
      }

      items.push(...page.data)
    }
  }

  return items
}

export async function fetchAdminProductCatalog(
  token: string,
  signal: AbortSignal,
): Promise<AdminProductCatalog> {
  const [products, brands, categories] = await Promise.all([
    fetchAllPages<AdminProduct>('products', token, signal),
    fetchAllPages<AdminCatalogItem>('brands', token, signal),
    fetchAllPages<AdminCatalogItem>('categories', token, signal),
  ])

  return { products, brands, categories }
}

export async function fetchAdminProduct(
  id: number,
  token: string,
  signal: AbortSignal,
): Promise<AdminProduct> {
  const response = await apiRequest<ResourceResponse<AdminProduct>>(
    `v1/admin/products/${id}`,
    { token, signal },
  )

  return response.data
}

export async function createAdminProduct(
  input: AdminProductInput,
  token: string,
): Promise<AdminProduct> {
  const response = await apiRequest<ResourceResponse<AdminProduct>>('v1/admin/products', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
    token,
  })

  return response.data
}

export async function updateAdminProduct(
  id: number,
  input: AdminProductInput,
  token: string,
): Promise<AdminProduct> {
  const response = await apiRequest<ResourceResponse<AdminProduct>>(
    `v1/admin/products/${id}`,
    {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(input),
      token,
    },
  )

  return response.data
}

export async function deleteAdminProduct(id: number, token: string): Promise<void> {
  await apiRequest<void>(`v1/admin/products/${id}`, {
    method: 'DELETE',
    token,
  })
}
