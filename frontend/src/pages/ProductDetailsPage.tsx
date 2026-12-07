import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router'
import Container from '../components/Container'
import SectionHeading from '../components/SectionHeading'
import SecondaryButton from '../components/SecondaryButton'
import WhatsAppButton from '../components/WhatsAppButton'
import type { Product } from '../data/products'
import { ApiRequestError } from '../services/api'
import { fetchPublicProduct } from '../services/publicProducts'

type RemoteProductResult =
  | { slug: string; reloadKey: number; status: 'error'; message: string; notFound: boolean }
  | { slug: string; reloadKey: number; status: 'loaded'; product: Product }

function ProductDetailsPage() {
  const { productId } = useParams()
  const [reloadKey, setReloadKey] = useState(0)
  const [activeImageId, setActiveImageId] = useState<string | null>(null)
  const [remoteProductResult, setRemoteProductResult] =
    useState<RemoteProductResult | null>(null)

  useEffect(() => {
    if (!productId) {
      return
    }

    const controller = new AbortController()

    void fetchPublicProduct(productId, controller.signal)
      .then((product) =>
        setRemoteProductResult({
          slug: productId,
          reloadKey,
          status: 'loaded',
          product,
        }),
      )
      .catch((error: unknown) => {
        if (controller.signal.aborted) {
          return
        }

        setRemoteProductResult({
          slug: productId,
          reloadKey,
          status: 'error',
          message:
            error instanceof Error ? error.message : 'The product could not be loaded.',
          notFound: error instanceof ApiRequestError && error.status === 404,
        })
      })

    return () => controller.abort()
  }, [productId, reloadKey])

  const currentRemoteResult =
    remoteProductResult !== null &&
    remoteProductResult.slug === productId &&
    remoteProductResult.reloadKey === reloadKey
      ? remoteProductResult
      : null
  const product = currentRemoteResult?.status === 'loaded' ? currentRemoteResult.product : null
  const primaryImage = product?.images?.find((image) => image.isPrimary) ?? product?.images?.[0]
  const activeImage =
    product?.images?.find((image) => image.id === activeImageId) ?? primaryImage

  if (!productId) {
    return (
      <ProductNotFound message="A product identifier was not provided." />
    )
  }

  if (!currentRemoteResult) {
    return (
      <section className="product-not-found" role="status">
        <Container className="product-not-found-content">
          <p className="product-details-eyebrow">CATALOGUE / LOADING</p>
          <SectionHeading
            level={1}
            title="LOADING PRODUCT"
            description="Loading product details and images."
          />
        </Container>
      </section>
    )
  }

  if (currentRemoteResult?.status === 'error') {
    return (
      <section className="product-not-found">
        <Container className="product-not-found-content">
          <p className="product-details-eyebrow">
            CATALOGUE / {currentRemoteResult.notFound ? '404' : 'UNAVAILABLE'}
          </p>
          <SectionHeading
            level={1}
            title={currentRemoteResult.notFound ? 'PRODUCT NOT FOUND' : 'PRODUCT UNAVAILABLE'}
            description={currentRemoteResult.message}
          />
          {!currentRemoteResult.notFound && (
            <button
              type="button"
              className="button button-secondary"
              onClick={() => setReloadKey((key) => key + 1)}
            >
              Retry
            </button>
          )}
          <SecondaryButton href="/products">Back to Products</SecondaryButton>
        </Container>
      </section>
    )
  }

  if (!product) {
    return <ProductNotFound message="This product is no longer available." />
  }

  const enquiryMessage = `Enquiry about ${product.name}${product.partNumber ? `, part number ${product.partNumber}` : ''}`

  return (
    <div className="product-details-page">
      <section className="product-details-heading">
        <Container>
          <nav className="product-details-breadcrumb" aria-label="Breadcrumb">
            <ol>
              <li><Link to="/">Home</Link></li>
              <li aria-hidden="true">/</li>
              <li><Link to="/products">Products</Link></li>
              <li aria-hidden="true">/</li>
              <li aria-current="page">{product.name}</li>
            </ol>
          </nav>
          <p className="product-details-eyebrow">
            {product.category.toUpperCase()} / PRODUCT
          </p>
          <h1>{product.name}</h1>
        </Container>
      </section>

      <Container>
        <div className="product-details-layout">
          <div className="product-gallery">
            <figure className="product-gallery-main">
              <img
                src={activeImage?.url ?? product.imageUrl}
                alt={activeImage?.altText ?? product.imageAlt}
              />
              <figcaption>
                {activeImage
                  ? activeImage.isPrimary
                    ? 'Primary product image'
                    : 'Product image'
                  : 'No product image available'}
              </figcaption>
            </figure>
            {product.images && product.images.length > 0 ? (
              <div className="product-gallery-thumbnails" aria-label="Product image gallery">
                {product.images.map((image) => (
                  <button
                    className={`product-gallery-thumbnail${activeImage?.id === image.id ? ' is-active' : ''}`}
                    key={image.id}
                    type="button"
                    aria-label={`Show ${image.isPrimary ? 'primary ' : ''}product image`}
                    aria-pressed={activeImage?.id === image.id}
                    onClick={() => setActiveImageId(image.id)}
                  >
                    <img src={image.url} alt="" />
                  </button>
                ))}
              </div>
            ) : null}
          </div>

          <section className="product-details-summary" aria-labelledby="product-summary-title">
            <p className="product-details-eyebrow">PRODUCT INFORMATION</p>
            <h2 id="product-summary-title">{product.name}</h2>

            <dl className="product-attributes">
              <div>
                <dt>Brand</dt>
                <dd>{product.brand}</dd>
              </div>
              <div>
                <dt>Part number</dt>
                <dd>{product.partNumber ?? 'Not provided'}</dd>
              </div>
              <div>
                <dt>Category</dt>
                <dd>{product.category}</dd>
              </div>
            </dl>

            <div className="product-description">
              <h3>Description</h3>
              <p>{product.description ?? 'Product details are not provided. Contact TriMax Auto Parts for more information.'}</p>
            </div>

            <div className="product-details-actions">
              <WhatsAppButton variant="inline" message={enquiryMessage} />
              <SecondaryButton href="/products">Back to Products</SecondaryButton>
            </div>
          </section>
        </div>
      </Container>

    </div>
  )
}

function ProductNotFound({ message }: { message: string }) {
  return (
    <section className="product-not-found">
      <Container className="product-not-found-content">
        <p className="product-details-eyebrow">CATALOGUE / 404</p>
        <SectionHeading level={1} title="PRODUCT NOT FOUND" description={message} />
        <SecondaryButton href="/products">Back to Products</SecondaryButton>
      </Container>
    </section>
  )
}

export default ProductDetailsPage
