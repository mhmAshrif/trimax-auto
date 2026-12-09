import { apiRequest } from './api'

export type CustomerEnquiryInput = {
  name: string
  email: string
  phone: string
  subject: string
  message: string
}

type CustomerEnquiryResponse = {
  data: {
    id: number
    status: string
  }
}

export async function submitCustomerEnquiry(
  enquiry: CustomerEnquiryInput,
): Promise<void> {
  const response = await apiRequest<CustomerEnquiryResponse>(
    'v1/customer-enquiries',
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(enquiry),
    },
  )

  if (
    typeof response.data?.id !== 'number' ||
    typeof response.data.status !== 'string'
  ) {
    throw new Error('The inquiry submission returned an invalid response.')
  }
}
