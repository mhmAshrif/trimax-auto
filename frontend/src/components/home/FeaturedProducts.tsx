import { useEffect, useState } from 'react'
import Container from '../Container'
import SectionHeading from '../SectionHeading'
import SecondaryButton from '../SecondaryButton'
import ProductCard from '../ProductCard'
import type { Product } from '../../data/products'
import { fetchPublicProducts } from '../../services/publicProducts'

type CatalogueState =
  | { status: 'loading' }
  | { status: 'error'; message: string }
  | { status: 'loaded'; products: Product[] }

function FeaturedProducts() {
  const [catalogueState, setCatalogueState] = useState<CatalogueState>({
    status: 'loading',
  })
  const [reloadKey, setReloadKey] = useState(0)

  useEffect(() => {
    const controller = new AbortController()

    void fetchPublicProducts(controller.signal)
      .then((products) => setCatalogueState({ status: 'loaded', products }))
      .catch((error: unknown) => {
        if (controller.signal.aborted) {
          return
        }

        setCatalogueState({
          status: 'error',
          message:
            error instanceof Error
              ? error.message
              : 'The product catalogue could not be loaded.',
        })
      })

    return () => controller.abort()
  }, [reloadKey])

  const products =
    catalogueState.status === 'loaded' ? catalogueState.products.slice(0, 6) : []

  return (
    <section className="products-section" id="products" aria-labelledby="products-title">
      <Container>
        <div className="products-heading-row">
          <SectionHeading
            title="OUR PRODUCTS"
            titleId="products-title"
            eyebrow="THREE-WHEELER SPARE PARTS"
            description="Explore spare parts for Bajaj, Piaggio, TVS and other three-wheelers, sourced from recognized brands with quality and reliability in mind."
          />
          <SecondaryButton href="/products" className="products-view-all">View All Products <span aria-hidden="true">↗</span></SecondaryButton>
        </div>

        {products.length > 0 && (
          <div className="product-grid">
            {products.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        )}

        {catalogueState.status === 'loading' && (
          <p className="products-catalogue-notice" role="status">
            Loading products from the live catalogue.
          </p>
        )}
        {catalogueState.status === 'error' && (
          <p className="products-catalogue-notice" role="alert">
            Live catalogue unavailable: {catalogueState.message}
            <button
              type="button"
              className="button button-secondary"
              onClick={() => setReloadKey((key) => key + 1)}
            >
              Retry
            </button>
          </p>
        )}
        {catalogueState.status === 'loaded' && products.length === 0 && (
          <p className="products-catalogue-notice" role="status">
            No active products are currently available.
          </p>
        )}
      </Container>
    </section>
  )
}

export default FeaturedProducts