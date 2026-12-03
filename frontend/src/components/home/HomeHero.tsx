import heroImage from '../../assets/Rainy Tuk-Tuk Night Drive (0.5x)-1.gif'
import Container from '../Container'
import PrimaryButton from '../PrimaryButton'
import SecondaryButton from '../SecondaryButton'

function HomeHero() {
  return (
    <section className="home-hero" aria-labelledby="home-hero-title">
      <figure className="home-hero-visual">
        <img
          src={heroImage}
          alt=""
          aria-hidden="true"
        />
      </figure>
      <Container className="home-hero-grid">
        <div className="home-hero-copy">
          <p className="home-eyebrow"><span /> TRIMAX AUTO <span className="eyebrow-slash">/</span> WHOLESALE THREE-WHEELER PARTS</p>
          <h1 id="home-hero-title">
            THREE-WHEELER SPARE PARTS.
            <span>WHOLESALE SUPPLY.</span>
          </h1>
          <p className="home-hero-description">
            Discover a wide range of three-wheeler spare parts at Trimax Auto. We are dedicated to wholesale supply, offering products across leading brands and essential parts categories. Find the parts you need with ease and connect with our team for product enquiries and support.{' '}
            <strong>Your trusted destination for three-wheeler spare parts.</strong>
          </p>
          <div className="home-hero-actions">
            <PrimaryButton href="/products">Explore Products <span aria-hidden="true">↗</span></PrimaryButton>
            <SecondaryButton href="/contact">Contact Us</SecondaryButton>
          </div>
          <p className="home-hero-note">THREE-WHEELER SPARE PARTS <span>/</span> WHOLESALE ENQUIRIES</p>
        </div>
      </Container>
    </section>
  )
}

export default HomeHero