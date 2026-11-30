import { apiRequest } from './api'

export type AdminEnquiryStatus = 'pending' | 'contacted' | 'completed'

export type AdminDashboardEnquiry = {
  id: number
  name: string
  email: string
  subject: string | null
  message: string
  status: AdminEnquiryStatus
  created_at: string
}

export type AdminDashboardData = {
  totalProducts: number
  activeProducts: number
  totalBrands: number
  totalCategories: number
  pendingEnquiries: number
  recentEnquiries: AdminDashboardEnquiry[]
}

type PaginationMeta = {
  total: number
  last_page: number
}

type PaginatedResponse<T> = {
  data: T[]
  meta: PaginationMeta
}

type ProductActiveState = {
  is_active: boolean
}

const PRODUCT_PAGE_SIZE = 100
const PRODUCT_PAGE_BATCH_SIZE = 4
const RECENT_ENQUIRY_LIMIT = 5

async function fetchPage<T>(
  endpoint: string,
  page: number,
  perPage: number,
  token: string,
  signal: AbortSignal,
  filters: Record<string, string> = {},
): Promise<PaginatedResponse<T>> {
  const query = new URLSearchParams({
    ...filters,
    per_page: String(perPage),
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

async function fetchProductCounts(
  token: string,
  signal: AbortSignal,
): Promise<{ total: number; active: number }> {
  const firstPage = await fetchPage<ProductActiveState>(
    'products',
    1,
    PRODUCT_PAGE_SIZE,
    token,
    signal,
  )
  let active = firstPage.data.reduce((count, product) => {
    if (typeof product.is_active !== 'boolean') {
      throw new Error('The admin products API returned a product without an active status.')
    }

    return count + Number(product.is_active)
  }, 0)

  for (
    let firstBatchPage = 2;
    firstBatchPage <= firstPage.meta.last_page;
    firstBatchPage += PRODUCT_PAGE_BATCH_SIZE
  ) {
    const pageNumbers = Array.from(
      { length: Math.min(PRODUCT_PAGE_BATCH_SIZE, firstPage.meta.last_page - firstBatchPage + 1) },
      (_, index) => firstBatchPage + index,
    )
    const pages = await Promise.all(
      pageNumbers.map((page) =>
        fetchPage<ProductActiveState>(
          'products',
          page,
          PRODUCT_PAGE_SIZE,
          token,
          signal,
        ),
      ),
    )

    for (const page of pages) {
      if (
        page.meta.total !== firstPage.meta.total ||
        page.meta.last_page !== firstPage.meta.last_page
      ) {
        throw new Error('The product catalogue changed while dashboard data was loading. Retry to refresh.')
      }

      active += page.data.reduce((count, product) => {
        if (typeof product.is_active !== 'boolean') {
          throw new Error('The admin products API returned a product without an active status.')
        }

        return count + Number(product.is_active)
      }, 0)
    }
  }

  return { total: firstPage.meta.total, active }
}

export async function fetchAdminDashboardData(
  token: string,
  signal: AbortSignal,
): Promise<AdminDashboardData> {
  const [
    productCounts,
    brands,
    categories,
    pendingEnquiries,
    recentEnquiries,
  ] = await Promise.all([
    fetchProductCounts(token, signal),
    fetchPage('brands', 1, 1, token, signal),
    fetchPage('categories', 1, 1, token, signal),
    fetchPage('customer-enquiries', 1, 1, token, signal, { status: 'pending' }),
    fetchPage<AdminDashboardEnquiry>(
      'customer-enquiries',
      1,
      RECENT_ENQUIRY_LIMIT,
      token,
      signal,
    ),
  ])

  return {
    totalProducts: productCounts.total,
    activeProducts: productCounts.active,
    totalBrands: brands.meta.total,
    totalCategories: categories.meta.total,
    pendingEnquiries: pendingEnquiries.meta.total,
    recentEnquiries: recentEnquiries.data,
  }
}
