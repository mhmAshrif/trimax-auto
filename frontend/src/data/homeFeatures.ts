export type HomeFeature = {
  id: string
  title: string
  description: string
  icon: 'shield-check' | 'package-check' | 'handshake' | 'truck' | 'search-check' | 'message-circle'
}

export const homeFeatures: HomeFeature[] = [
  {
    id: 'quality-focused-parts',
    title: 'Quality-Focused Parts',
    description: 'We focus on providing spare parts selected to meet the needs of three-wheeler owners and businesses.',
    icon: 'shield-check',
  },
  {
    id: 'wide-product-selection',
    title: 'Wide Product Selection',
    description: 'Explore a range of three-wheeler spare parts across different brands and categories.',
    icon: 'package-check',
  },
  {
    id: 'customer-focused-service',
    title: 'Customer-Focused Service',
    description: 'We aim to understand your requirements and help you find the parts you need.',
    icon: 'handshake',
  },
  {
    id: 'wholesale-solutions',
    title: 'Wholesale Solutions',
    description: 'Dedicated to serving wholesale spare parts requirements for businesses and retailers.',
    icon: 'truck',
  },
  {
    id: 'easy-product-discovery',
    title: 'Easy Product Discovery',
    description: 'Browse products by brand and category to find the spare parts you are looking for.',
    icon: 'search-check',
  },
  {
    id: 'easy-enquiry-support',
    title: 'Easy Enquiry Support',
    description: 'Contact us through WhatsApp, phone, or email to enquire about products and availability.',
    icon: 'message-circle',
  },
  {
    id: 'genuine-oem-parts',
    title: 'Genuine OEM Parts',
    description: 'Access genuine OEM spare parts designed to meet original equipment standards.',
    icon: 'shield-check',
  },
  {
    id: 'competitive-prices-special-offers',
    title: 'Competitive Prices & Special Offers',
    description: 'Explore attractive price ranges and special offers on selected spare parts.',
    icon: 'package-check',
  },
]