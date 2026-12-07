import type { CSSProperties } from 'react'
import { useRef } from 'react'
import { featuredBrands, otherBrands } from '../../data/brands'
import companyLogo from '../../assets/trimax-logo-transparent.png'
import Container from '../Container'
import SectionHeading from '../SectionHeading'
import SecondaryButton from '../SecondaryButton'

function BrandStrip() {
  const brandTrack = useRef<HTMLDivElement>(null)
  const renderBrandCards = (duplicate = false) => featuredBrands.map((brand) => (
    <div className={`brand-placeholder${brand.featured ? ' is-featured' : ''}`} key={`${brand.id}${duplicate ? '-loop' : ''}`}>
      {brand.featured && <span className="brand-placeholder-label">FEATURED BRAND</span>}
      <img className="brand-logo-image" src={brand.logoUrl} alt={`${brand.name} logo`} />
    </div>
  ))

  return (
    <section className="brands-section" id="brands" aria-labelledby="brands-title">
      <Container>
        <div className="brands-heading-row">
          <SectionHeading
            title="OUR MAIN BRANDS"
            titleId="brands-title"
            eyebrow="FEATURED BRANDS"
            description="We source three-wheeler parts associated with Piaggio, Bajaj, TVS and Mahindra, with a focus on dependable quality for everyday repairs and business needs."
          />
          <div className="brand-scroll-controls" aria-label="Brand list controls">
            <button
              type="button"
              className="button button-secondary icon-button"
              aria-label="Scroll brands left"
              onClick={() => brandTrack.current?.scrollBy({ left: -260, behavior: 'smooth' })}
            >
              <span aria-hidden="true">←</span>
            </button>
            <button
              type="button"
              className="button button-secondary icon-button"
              aria-label="Scroll brands right"
              onClick={() => brandTrack.current?.scrollBy({ left: 260, behavior: 'smooth' })}
            >
              <span aria-hidden="true">→</span>
            </button>
          </div>
        </div>

        <div className="brand-track" ref={brandTrack} tabIndex={0} aria-label="Main brand logos">
          <div className="brand-track-rail">
            <div className="brand-track-group">{renderBrandCards()}</div>
            <div className="brand-track-group" aria-hidden="true">{renderBrandCards(true)}</div>
          </div>
        </div>
        <div className="other-brands">
          <div className="other-brands-heading">
            <h3 className="other-brands-title">OTHER BRANDS</h3>
            <p className="other-brands-description">
              Explore more brands across electrical, engine, bearing and other spare-parts categories.
            </p>
          </div>
          <div className="other-brands-orbit">
            <div className="other-brands-hub">
              <img src={companyLogo} alt="TriMax Auto Parts" />
            </div>
            {otherBrands.map((brand, index) => {
              const orbitStyle: CSSProperties = {
                offsetDistance: `${(index / otherBrands.length) * 100}%`,
                animationDelay: `-${(index / otherBrands.length) * 48}s`,
              }

              return (
                <article className="other-brand-card" key={brand.id} style={orbitStyle}>
                  <div className="other-brand-logo">
                    <img src={brand.logoUrl} alt="" loading="lazy" />
                  </div>
                  <span>{brand.name}</span>
                </article>
              )
            })}
          </div>
        </div>
        <div className="brand-strip-cta">
          <SecondaryButton href="/brands">View All Brands <span aria-hidden="true">↗</span></SecondaryButton>
        </div>
      </Container>
    </section>
  )
}

export default BrandStrip