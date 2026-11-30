import { useEffect, useState } from 'react'
import Container from '../Container'
import SectionHeading from '../SectionHeading'
import SecondaryButton from '../SecondaryButton'
import ProductCard from '../ProductCard'
import { demoProducts, type Product } from '../../data/products'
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

  const liveProducts =
    catalogueState.status === 'loaded' ? catalogueState.products : []
  const products = (liveProducts.length > 0 ? liveProducts : demoProducts).slice(0, 6)
  const isShowingDemoProducts = liveProducts.length === 0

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

        <div className="product-grid">
          {products.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>

        {isShowingDemoProducts && (
          <p className="products-demo-notice" role="status">
            {catalogueState.status === 'error'
              ? `Live catalogue unavailable: ${catalogueState.message} Showing sample products.`
              : catalogueState.status === 'loaded'
                ? 'No active products are available. Showing sample products.'
                : 'Loading the live catalogue. Showing sample products temporarily.'}
            {catalogueState.status === 'error' && (
              <button
                type="button"
                className="button button-secondary"
                onClick={() => setReloadKey((key) => key + 1)}
              >
                Retry
              </button>
            )}
          </p>
        )}
      </Container>
    </section>
  )
}

export default FeaturedProducts