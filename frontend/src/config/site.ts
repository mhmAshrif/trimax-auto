export const contactPhoneNumbers = [
  '+94 777 65 65 77',
  '+94 77 047 4546',
] as const

export const siteConfig = {
  companyName: 'TriMax Auto Parts',
  companyDescription: 'Your Trusted Wholesale Partner for Genuine Three-Wheeler Spare Parts.',
  whatsappPhoneNumber: import.meta.env.VITE_WHATSAPP_PHONE || '94770474546',
  contact: {
    email: 'info@trimaxauto.lk',
    phone: contactPhoneNumbers.join(' / '),
    address: 'NO.08, CINEMA HALL ROAD, KURUWITA, RATNAPURA, SRI LANKA',
    businessHours: 'Contact us to confirm current business hours.',
  },
  navigation: [
    { label: 'Home', href: '/' },
    { label: 'Products', href: '/products' },
    { label: 'Brands', href: '/brands' },
    { label: 'About Us', href: '/about' },
    { label: 'Services', href: '/services' },
    { label: 'Contact Us', href: '/contact' },
  ],
  footerBrands: [
    'Piaggio Parts',
    'Bajaj Parts',
    'TVS Parts',
    'Mahindra Parts',
  ],
  socialLinks: [
    { label: 'LinkedIn', url: '' },
    { label: 'Instagram', url: '' },
    { label: 'Facebook', url: '' },
    { label: 'TikTok', url: '' },
  ],
} as const