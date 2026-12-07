import aboutImage from '../../assets/About image.png'
import Container from '../Container'
import PrimaryButton from '../PrimaryButton'
import SectionHeading from '../SectionHeading'
import { aboutUsContent } from '../../data/aboutUs'

function AboutSection() {
  return (
    <section className="about-section" id="about-us" aria-labelledby="about-title">
      <Container className="about-grid">
        <figure className="about-visual">
          <img
            src={aboutImage}
            alt="Display of three-wheeler spare parts, including engine components, electrical parts, and shock absorbers."
            loading="lazy"
          />
        </figure>
        <div className="about-copy">
          <SectionHeading
            title="ABOUT TRIMAX AUTO PARTS"
            titleId="about-title"
            eyebrow="COMPANY PROFILE"
            description={aboutUsContent.introduction}
          />
          <PrimaryButton href="/about">Learn More <span aria-hidden="true">↗</span></PrimaryButton>
        </div>
      </Container>
    </section>
  )
}

export default AboutSection