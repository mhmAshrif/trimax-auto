import heroImage from '../../assets/Gemini_Generated_Image_ta2olkta2olkta2o.jpeg'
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
          <p className="home-eyebrow"><span /> TRIMAX AUTO PARTS <span className="eyebrow-slash">/</span> YOUR DIRECT IMPORTER & TRUSTED WHOLESALE PARTNER FOR THREE WHEEL SPARE PARTS</p>
          <h1 id="home-hero-title">
            THREE-WHEELER SPARE PARTS.
            <span>WHOLESALE SUPPLY.</span>
          </h1>
          <p className="home-hero-description">
            Discover a comprehensive range of genuine three-wheeler spare parts  at Trimax Auto Parts. We specialise in the wholesale supply and distribution of genuine spare parts for leading three-wheeler brands, including Piaggio, Bajaj, TVS and Mahindra. From essential components to a wide range of replacement parts, we are committed to providing quality products, reliable supply and trusted wholesale service across Sri Lanka. Explore our product range and connect with our team for product enquiries and assistance.{' '}
            <strong>Your Trusted Wholesale Partner for Genuine Three-Wheeler Spare Parts.</strong>
          </p>
          <div className="home-hero-actions">
            <PrimaryButton href="/products">Explore Products <span aria-hidden="true">↗</span></PrimaryButton>
            <SecondaryButton href="/contact">Contact Us</SecondaryButton>
          </div>
          <p className="home-hero-note">THREE-WHEELER SPARE PARTS <span>/</span> WHOLESALE INQUIRIES</p>
        </div>
      </Container>
    </section>
  )
}

export default HomeHero