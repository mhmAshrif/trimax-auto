export const contactPhoneNumbers = [
  '+94 777 65 65 77',
  '+94 77 047 4546',
] as const

export const siteConfig = {
  companyName: 'Trimax Auto',
  companyDescription: 'Wholesale supply of spare parts focused exclusively on three-wheelers.',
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
  socialLinks: [
    { label: 'LinkedIn', url: '' },
    { label: 'Instagram', url: '' },
    { label: 'Facebook', url: '' },
  ],
} as const