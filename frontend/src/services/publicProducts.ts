import { apiAssetUrl, apiRequest } from './api'
import type { Product, ProductGalleryImage } from '../data/products'
import productImagePlaceholder from '../assets/product-image-placeholder.svg'

type PublicProductRecord = {
  id: number
  name: string
  slug: string
  sku: string | null
  description: string | null
  brand: { name: string } | null
  brands?: { name: string }[]
  category: { name: string } | null
  images: {
    id: number
    path: string
    url?: string
    alt_text: string | null
    is_primary: boolean
    sort_order: number
  }[]
}

type PublicProductResponse = {
  data: PublicProductRecord
}

type PublicProductPage = {
  data: PublicProductRecord[]
  meta: {
    total: number
    last_page: number
  }
}

function toProduct(record: PublicProductRecord): Product {
  const images: ProductGalleryImage[] = record.images.map((image) => ({
    id: String(image.id),
    url: image.url && /^https?:\/\//i.test(image.url)
      ? image.url
      : apiAssetUrl(image.path),
    altText: image.alt_text || record.name,
    isPrimary: image.is_primary,
  }))
  const primaryImage = images.find((image) => image.isPrimary) ?? images[0]

  return {
    id: record.slug,
    slug: record.slug,
    name: record.name,
    brand: record.brands?.length
      ? record.brands.map((brand) => brand.name).join(', ')
      : record.brand?.name ?? 'Unspecified',
    brandNames: record.brands?.length
      ? record.brands.map((brand) => brand.name)
      : record.brand
        ? [record.brand.name]
        : [],
    partNumber: record.sku ?? undefined,
    category: record.category?.name ?? 'Uncategorized',
    description: record.description ?? undefined,
    imageUrl: primaryImage?.url ?? productImagePlaceholder,
    imageAlt: primaryImage?.altText ?? `No product image available for ${record.name}.`,
    images,
    isDemonstration: false,
  }
}

async function fetchProductPage(
  page: number,
  signal: AbortSignal,
): Promise<PublicProductPage> {
  const query = new URLSearchParams({ per_page: '100', page: String(page) })
  const response = await apiRequest<PublicProductPage>(
    `v1/products?${query.toString()}`,
    { signal },
  )

  if (
    !Array.isArray(response.data) ||
    !Number.isSafeInteger(response.meta?.total) ||
    response.meta.total < 0 ||
    !Number.isSafeInteger(response.meta?.last_page) ||
    response.meta.last_page < 1
  ) {
    throw new Error('The public products API returned invalid pagination data.')
  }

  return response
}

export async function fetchPublicProducts(signal: AbortSignal): Promise<Product[]> {
  const firstPage = await fetchProductPage(1, signal)
  const records = [...firstPage.data]

  for (let page = 2; page <= firstPage.meta.last_page; page += 1) {
    const nextPage = await fetchProductPage(page, signal)

    if (
      nextPage.meta.total !== firstPage.meta.total ||
      nextPage.meta.last_page !== firstPage.meta.last_page
    ) {
      throw new Error('The public product catalogue changed while loading. Retry to refresh.')
    }

    records.push(...nextPage.data)
  }

  return records.map(toProduct)
}

export async function fetchPublicProduct(
  slug: string,
  signal: AbortSignal,
): Promise<Product> {
  const response = await apiRequest<PublicProductResponse>(
    `v1/products/${encodeURIComponent(slug)}`,
    { signal },
  )

  if (!response.data || !Array.isArray(response.data.images)) {
    throw new Error('The public product API returned invalid product data.')
  }

  return toProduct(response.data)
}
