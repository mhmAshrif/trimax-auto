import { useEffect, useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import Container from '../components/Container'
import SectionHeading from '../components/SectionHeading'
import ProductCard from '../components/ProductCard'
import ProductFilters from '../components/ProductFilters'
import { demoProducts } from '../data/products'
import { fetchPublicProducts } from '../services/publicProducts'

const DEMO_BRANDS = ['Piaggio', 'Bajaj', 'TVS', 'Mahindra']
const DEMO_CATEGORIES = [
  'Electrical Parts',
  'Shocks & Absorbers',
  'Engine Parts',
  'Brake Parts',
  'Body Parts',
  'Cables',
  'Engine Oil',
]

const SORT_OPTIONS = [
  { value: 'name-asc', label: 'Name: A to Z' },
  { value: 'name-desc', label: 'Name: Z to A' },
  { value: 'brand', label: 'Brand' },
]

type SortOrder = 'name-asc' | 'name-desc' | 'brand'
const PAGE_SIZE_OPTIONS = [4, 8, 12]

type CatalogueState =
  | { status: 'loading' }
  | { status: 'error'; message: string }
  | { status: 'loaded'; products: typeof demoProducts }

function getProductBrands(product: (typeof demoProducts)[number]): string[] {
  return product.brandNames ?? product.brand.split(',').map((brand) => brand.trim()).filter(Boolean)
}

function ProductsPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const [catalogueState, setCatalogueState] = useState<CatalogueState>({
    status: 'loading',
  })
  const [reloadKey, setReloadKey] = useState(0)
  const [searchName, setSearchName] = useState('')
  const [searchPartNumber, setSearchPartNumber] = useState('')
  const requestedBrand = searchParams.get('brand') ?? ''
  const [selectedCategory, setSelectedCategory] = useState('')
  const [sort, setSort] = useState<SortOrder>('name-asc')
  const [pageSize, setPageSize] = useState(4)
  const [page, setPage] = useState(1)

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
            error instanceof Error ? error.message : 'The public product catalogue could not be loaded.',
        })
      })

    return () => controller.abort()
  }, [reloadKey])

  const isLiveCatalogue =
    catalogueState.status === 'loaded' && catalogueState.products.length > 0
  const products = isLiveCatalogue ? catalogueState.products : demoProducts
  const brands = useMemo(
    () =>
      isLiveCatalogue
        ? Array.from(new Set(products.flatMap(getProductBrands))).sort()
        : DEMO_BRANDS,
    [isLiveCatalogue, products],
  )
  const categories = useMemo(
    () =>
      isLiveCatalogue
        ? Array.from(new Set(products.map((product) => product.category))).sort()
        : DEMO_CATEGORIES,
    [isLiveCatalogue, products],
  )
  const selectedBrand = brands.includes(requestedBrand) ? requestedBrand : ''
  const filteredProducts = useMemo(() => {
    const normalizedName = searchName.trim().toLocaleLowerCase()
    const normalizedPartNumber = searchPartNumber.trim().toLocaleLowerCase()

    return products.filter((product) => {
      const matchesName = !normalizedName || product.name.toLocaleLowerCase().includes(normalizedName)
      const matchesPartNumber = !normalizedPartNumber ||
        product.partNumber?.toLocaleLowerCase().includes(normalizedPartNumber)
      const matchesBrand = !selectedBrand || getProductBrands(product).includes(selectedBrand)
      const matchesCategory = !selectedCategory || product.category === selectedCategory

      return matchesName && matchesPartNumber && matchesBrand && matchesCategory
    })
  }, [products, searchName, searchPartNumber, selectedBrand, selectedCategory])

  const sortedProducts = useMemo(() => {
    const products = [...filteredProducts]

    products.sort((first, second) => {
      if (sort === 'name-desc') return second.name.localeCompare(first.name)
      if (sort === 'brand') {
        return first.brand.localeCompare(second.brand) || first.name.localeCompare(second.name)
      }
      return first.name.localeCompare(second.name)
    })

    return products
  }, [filteredProducts, sort])

  const totalPages = Math.max(1, Math.ceil(sortedProducts.length / pageSize))
  const visiblePage = Math.min(page, totalPages)
  const paginatedProducts = sortedProducts.slice((visiblePage - 1) * pageSize, visiblePage * pageSize)

  function resetPage() {
    setPage(1)
  }

  function clearFilters() {
    setSearchName('')
    setSearchPartNumber('')
    setSelectedCategory('')
    setSearchParams((current) => {
      const next = new URLSearchParams(current)
      next.delete('brand')
      return next
    }, { replace: true })
    resetPage()
  }

  function changeBrand(brand: string) {
    setSearchParams((current) => {
      const next = new URLSearchParams(current)
      if (brand) next.set('brand', brand)
      else next.delete('brand')
      return next
    }, { replace: true })
    resetPage()
  }

  return (
    <div className="products-page">
      <div className="products-page-heading">
        <Container>
          <nav className="products-breadcrumb" aria-label="Breadcrumb">
            <ol>
              <li><Link to="/">Home</Link></li>
              <li aria-hidden="true">/</li>
              <li aria-current="page">Products</li>
            </ol>
          </nav>
          <SectionHeading
            title="OUR PRODUCTS"
            level={1}
            description="Browse three-wheeler spare-parts listings. Contact Trimax Auto to confirm product details and current availability."
          />
          {!isLiveCatalogue && (
            <p className="products-demo-notice" role="status">
              {catalogueState.status === 'error'
                ? `Live catalogue unavailable: ${catalogueState.message} Showing demonstration products.`
                : catalogueState.status === 'loaded'
                  ? 'No active products are available. Showing demonstration products.'
                  : 'Loading the live catalogue. Showing demonstration products temporarily.'}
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
      </div>

      <Container className="products-content">
        <ProductFilters
          brands={brands}
          categories={categories}
          selectedBrand={selectedBrand}
          selectedCategory={selectedCategory}
          onBrandChange={changeBrand}
          onCategoryChange={(category) => { setSelectedCategory(category); resetPage() }}
          onClear={clearFilters}
          searchName={searchName}
          searchPartNumber={searchPartNumber}
          onSearchNameChange={(value) => { setSearchName(value); resetPage() }}
          onSearchPartNumberChange={(value) => { setSearchPartNumber(value); resetPage() }}
          matchCount={filteredProducts.length}
        />

        <div className="products-toolbar">
          <p className="products-result-count" aria-live="polite">
            Showing {paginatedProducts.length ? (visiblePage - 1) * pageSize + 1 : 0}
            –{Math.min(visiblePage * pageSize, sortedProducts.length)} of {sortedProducts.length} products
          </p>
          <div className="products-toolbar-controls">
            <label htmlFor="products-sort">Sort by</label>
          <select
            id="products-sort"
            value={sort}
              onChange={(event) => { setSort(event.target.value as SortOrder); resetPage() }}
          >
              {SORT_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>{option.label}</option>
            ))}
          </select>
            <label htmlFor="products-page-size">Per page</label>
            <select
              id="products-page-size"
              value={pageSize}
              onChange={(event) => { setPageSize(Number(event.target.value)); resetPage() }}
            >
              {PAGE_SIZE_OPTIONS.map((size) => <option key={size} value={size}>{size}</option>)}
            </select>
          </div>
        </div>

        {paginatedProducts.length > 0 ? (
          <div className="product-grid">
            {paginatedProducts.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        ) : (
          <div className="products-empty-state" role="status">
            <h2>No matching products</h2>
            <p>Try a different search term or clear your filters to see all listed products.</p>
            <button type="button" className="button button-secondary" onClick={clearFilters}>Clear filters</button>
          </div>
        )}

        {sortedProducts.length > pageSize && (
          <nav className="products-pagination" aria-label="Product pages">
            <button
              className="button button-secondary"
              onClick={() => setPage(visiblePage - 1)}
              disabled={visiblePage === 1}
              aria-label="Previous page"
            >
              Previous
            </button>
            <span aria-live="polite">Page {visiblePage} of {totalPages}</span>
            <button
              className="button button-secondary"
              onClick={() => setPage(visiblePage + 1)}
              disabled={visiblePage === totalPages}
              aria-label="Next page"
            >
              Next
            </button>
          </nav>
        )}
      </Container>
    </div>
  )
}

export default ProductsPage
