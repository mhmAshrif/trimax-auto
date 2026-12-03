import { Link } from 'react-router'
import Container from '../components/Container'
import SectionHeading from '../components/SectionHeading'
import { brands, otherBrands, type BrandListing } from '../data/brands'

function BrandCards({ items, showDescriptions = true }: { items: BrandListing[]; showDescriptions?: boolean }) {
  return (
    <div className="brand-directory-grid">
      {items.map((brand) => (
        <article
          className={`brand-directory-card${brand.featured ? ' is-featured' : ''}`}
          key={brand.id}
        >
          <div className="brand-directory-card-topline">
            <span>BRAND / {brand.id.toUpperCase()}</span>
            {brand.featured && <span className="brand-featured-label">FEATURED BRAND</span>}
          </div>
          <div className={`brand-logo-placeholder brand-logo-${brand.id}`}>
            <img className="brand-logo-image" src={brand.logoUrl} alt={`${brand.name} logo`} />
          </div>
          {showDescriptions && <p>{brand.description}</p>}
          <Link
            className="button button-secondary brand-products-link"
            to={`/products?brand=${encodeURIComponent(brand.name)}`}
          >
            View {brand.name} Products <span aria-hidden="true">↗</span>
          </Link>
        </article>
      ))}
    </div>
  )
}

function BrandsPage() {
  return (
    <div className="brands-page">
      <section className="brands-page-heading">
        <Container>
          <nav className="brands-breadcrumb" aria-label="Breadcrumb">
            <ol>
              <li><Link to="/">Home</Link></li>
              <li aria-hidden="true">/</li>
              <li aria-current="page">Brands</li>
            </ol>
          </nav>
          <SectionHeading
            level={1}
            title="OUR BRANDS"
            eyebrow="BRAND DIRECTORY"
            description="Explore the main three-wheeler brands we focus on, alongside additional brands across our wider spare-parts selection."
          />
        </Container>
      </section>

      <Container className="brands-page-content">
        <section className="brand-directory-section" aria-labelledby="main-brands-heading">
          <h2 id="main-brands-heading">Main Brands</h2>
          <p>Our core range focuses on parts for popular three-wheeler models.</p>
          <BrandCards items={brands} />
        </section>
        <section className="brand-directory-section" aria-labelledby="other-brands-heading">
          <h2 id="other-brands-heading">Other Brands</h2>
          <p>Discover additional names featured across our broader parts selection.</p>
          <BrandCards items={otherBrands} showDescriptions={false} />
        </section>
      </Container>
    </div>
  )
}

export default BrandsPage