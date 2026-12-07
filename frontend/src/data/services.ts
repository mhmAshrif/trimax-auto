export type ServiceInformation = {
  id: string
  title: string
  description: string
  icon: 'document' | 'conversation' | 'parts' | 'details'
}

export const services: ServiceInformation[] = [
  {
    id: 'wholesale-supply',
    title: 'Three-Wheeler Parts Wholesale',
    description: 'Our business is dedicated exclusively to wholesale three-wheeler spare parts. Contact us with your business enquiry.',
    icon: 'document',
  },
  {
    id: 'catalogue-enquiries',
    title: 'Catalogue Enquiries',
    description: 'Browse the published listings, then contact us with a product name or part number to discuss the item.',
    icon: 'conversation',
  },
  {
    id: 'availability-details',
    title: 'Availability and Product Details',
    description: 'Product details and stock may vary. Contact Trimax Auto Parts directly to confirm current availability.',
    icon: 'parts',
  },
  {
    id: 'direct-contact',
    title: 'Direct Wholesale Enquiries',
    description: 'Reach our team by phone, email, or WhatsApp to discuss your three-wheeler spare-parts requirements.',
    icon: 'details',
  },
]