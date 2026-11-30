// Product data for demonstration only. Replace with real data for production.
import type { CatalogItem } from '../types/catalog'
import productImagePlaceholder from '../assets/product-image-placeholder.svg'

export type Product = CatalogItem & {
  brand: string
  brandNames?: string[]
  partNumber?: string
  category: string
  imageUrl: string
  imageAlt: string
  images?: ProductGalleryImage[]
  slug?: string
  isDemonstration: boolean
}

export type ProductGalleryImage = {
  id: string
  url: string
  altText: string
  isPrimary: boolean
}

export const demoProducts: Product[] = [
  {
    id: 'demo-brake-pad-set',
    name: 'Brake Pad Set',
    brand: 'Piaggio',
    partNumber: 'DEMO-PBG-1001',
    category: 'Brake Parts',
    description: 'Demonstration listing. Contact Trimax Auto to confirm product details and current availability.',
    imageUrl: productImagePlaceholder,
    imageAlt: 'Illustrative placeholder; product photography has not been provided.',
    isDemonstration: true,
  },
  {
    id: 'demo-oil-filter',
    name: 'Engine Oil Filter',
    brand: 'Bajaj',
    partNumber: 'DEMO-BJG-2002',
    category: 'Engine Parts',
    description: 'Demonstration listing. Contact Trimax Auto to confirm product details and current availability.',
    imageUrl: productImagePlaceholder,
    imageAlt: 'Illustrative placeholder; product photography has not been provided.',
    isDemonstration: true,
  },
  {
    id: 'demo-chain-kit',
    name: 'Drive Chain Kit',
    brand: 'TVS',
    partNumber: 'DEMO-TVS-3003',
    category: 'Cables',
    description: 'Demonstration listing. Contact Trimax Auto to confirm product details and current availability.',
    imageUrl: productImagePlaceholder,
    imageAlt: 'Illustrative placeholder; product photography has not been provided.',
    isDemonstration: true,
  },
  {
    id: 'demo-headlamp-assembly',
    name: 'Headlamp Assembly',
    brand: 'Mahindra',
    partNumber: 'DEMO-MHD-4004',
    category: 'Electrical Parts',
    description: 'Demonstration listing. Contact Trimax Auto to confirm product details and current availability.',
    imageUrl: productImagePlaceholder,
    imageAlt: 'Illustrative placeholder; product photography has not been provided.',
    isDemonstration: true,
  },
  {
    id: 'demo-shock-absorber',
    name: 'Shock Absorber',
    brand: 'Piaggio',
    partNumber: 'DEMO-PBG-5005',
    category: 'Shocks & Absorbers',
    description: 'Demonstration listing. Contact Trimax Auto to confirm product details and current availability.',
    imageUrl: productImagePlaceholder,
    imageAlt: 'Illustrative placeholder; product photography has not been provided.',
    isDemonstration: true,
  },
  {
    id: 'demo-side-mirror',
    name: 'Side Mirror',
    brand: 'Bajaj',
    partNumber: 'DEMO-BJG-6006',
    category: 'Body Parts',
    description: 'Demonstration listing. Contact Trimax Auto to confirm product details and current availability.',
    imageUrl: productImagePlaceholder,
    imageAlt: 'Illustrative placeholder; product photography has not been provided.',
    isDemonstration: true,
  },
  {
    id: 'demo-spark-plug',
    name: 'Spark Plug',
    brand: 'TVS',
    partNumber: 'DEMO-TVS-7007',
    category: 'Engine Parts',
    description: 'Demonstration listing. Contact Trimax Auto to confirm product details and current availability.',
    imageUrl: productImagePlaceholder,
    imageAlt: 'Illustrative placeholder; product photography has not been provided.',
    isDemonstration: true,
  },
  {
    id: 'demo-clutch-cable',
    name: 'Clutch Cable',
    brand: 'Mahindra',
    partNumber: 'DEMO-MHD-8008',
    category: 'Cables',
    description: 'Demonstration listing. Contact Trimax Auto to confirm product details and current availability.',
    imageUrl: productImagePlaceholder,
    imageAlt: 'Illustrative placeholder; product photography has not been provided.',
    isDemonstration: true,
  },
  {
    id: 'demo-engine-oil',
    name: 'Three-Wheeler Engine Oil',
    brand: 'Mahindra',
    partNumber: 'DEMO-MHD-9009',
    category: 'Engine Oil',
    description: 'Demonstration listing. Contact Trimax Auto to confirm product grade, product details, and current availability.',
    imageUrl: productImagePlaceholder,
    imageAlt: 'Illustrative placeholder; product photography has not been provided.',
    isDemonstration: true,
  },
]
