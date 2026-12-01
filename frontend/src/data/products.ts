import type { CatalogItem } from '../types/catalog'

export type Product = CatalogItem & {
  brand: string
  brandNames?: string[]
  partNumber?: string
  category: string
  imageUrl: string
  imageAlt: string
  images?: ProductGalleryImage[]
  slug?: string
}

export type ProductGalleryImage = {
  id: string
  url: string
  altText: string
  isPrimary: boolean
}
