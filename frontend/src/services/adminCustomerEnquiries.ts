import { apiRequest } from './api'

export type AdminEnquiryStatus = 'pending' | 'contacted' | 'completed'

export type AdminCustomerEnquiry = {
  id: number
  product_id: number | null
  name: string
  email: string
  phone: string | null
  subject: string | null
  message: string
  status: AdminEnquiryStatus
  created_at: string
  product: {
    id: number
    name: string
    slug: string
    sku: string | null
  } | null
}

export type AdminCustomerEnquiryFilters = {
  search?: string
  status?: AdminEnquiryStatus
  page: number
  perPage: number
}

type PaginatedResponse<T> = {
  data: T[]
  meta: {
    current_page: number
    last_page: number
    per_page: number
    total: number
  }
}

type ResourceResponse<T> = {
  data: T
}

export async function fetchAdminCustomerEnquiries(
  token: string,
  signal: AbortSignal,
  filters: AdminCustomerEnquiryFilters,
): Promise<PaginatedResponse<AdminCustomerEnquiry>> {
  const query = new URLSearchParams({
    page: String(filters.page),
    per_page: String(filters.perPage),
  })

  if (filters.search) {
    query.set('search', filters.search)
  }
  if (filters.status) {
    query.set('status', filters.status)
  }

  const response = await apiRequest<PaginatedResponse<AdminCustomerEnquiry>>(
    `v1/admin/customer-enquiries?${query.toString()}`,
    { token, signal },
  )

  if (
    !Array.isArray(response.data) ||
    !Number.isSafeInteger(response.meta?.total) ||
    !Number.isSafeInteger(response.meta?.last_page)
  ) {
    throw new Error('The admin inquiries API returned invalid pagination data.')
  }

  return response
}

export async function updateAdminCustomerEnquiryStatus(
  id: number,
  status: AdminEnquiryStatus,
  token: string,
): Promise<AdminCustomerEnquiry> {
  const response = await apiRequest<ResourceResponse<AdminCustomerEnquiry>>(
    `v1/admin/customer-enquiries/${id}`,
    {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status }),
      token,
    },
  )

  return response.data
}
