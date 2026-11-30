import type { CatalogItem } from '../types/catalog'
import productImagePlaceholder from '../assets/product-image-placeholder.svg'

export type FeaturedProduct = CatalogItem & {
  brand: string
  imageAlt: string
  isDemonstration: true
}

export const featuredProducts: FeaturedProduct[] = [
  {
    id: 'demo-brake-pad-set',
    name: 'Brake pad set',
    category: 'Braking',
    brand: 'Demonstration listing',
    imageUrl: productImagePlaceholder,
    imageAlt: 'Illustrative placeholder; product photography has not been provided.',
    isDemonstration: true,
  },
  {
    id: 'demo-oil-filter',
    name: 'Engine oil filter',
    category: 'Engine',
    brand: 'Demonstration listing',
    imageUrl: productImagePlaceholder,
    imageAlt: 'Illustrative placeholder; product photography has not been provided.',
    isDemonstration: true,
  },
  {
    id: 'demo-chain-kit',
    name: 'Drive chain kit',
    category: 'Drivetrain',
    brand: 'Demonstration listing',
    imageUrl: productImagePlaceholder,
    imageAlt: 'Illustrative placeholder; product photography has not been provided.',
    isDemonstration: true,
  },
  {
    id: 'demo-headlamp-assembly',
    name: 'Headlamp assembly',
    category: 'Lighting',
    brand: 'Demonstration listing',
    imageUrl: productImagePlaceholder,
    imageAlt: 'Illustrative placeholder; product photography has not been provided.',
    isDemonstration: true,
  },
]