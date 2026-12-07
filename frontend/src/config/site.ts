export const contactPhoneNumbers = [
  '+94 777 65 65 77',
  '+94 77 047 4546',
] as const

export const siteConfig = {
  companyName: 'Trimax Auto Parts',
  companyDescription: 'Your Direct Importer & Trusted Wholesale Partner For Three Wheel Spare Parts',
  whatsappPhoneNumber: import.meta.env.VITE_WHATSAPP_PHONE || '94770474546',
  contact: {
    email: 'info@trimaxauto.lk',
    phone: contactPhoneNumbers.join(' / '),
    address: 'No.08, Cinema Hall Road, Kuruwita, Ratnapura, Sri Lanka',
    businessHours: 'Mon - Sat: 8:00 AM - 6:00 PM',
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