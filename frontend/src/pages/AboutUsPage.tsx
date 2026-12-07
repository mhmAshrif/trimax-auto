import Container from '../components/Container'
import SectionHeading from '../components/SectionHeading'
import SecondaryButton from '../components/SecondaryButton'
import LeadershipSection from '../components/home/LeadershipSection'
import WhyChooseUsValues from '../components/home/WhyChooseUsValues'
import { aboutUsContent } from '../data/aboutUs'
import aboutImage from '../assets/About image.png'

function AboutUsPage() {
  return (
    <div className="about-page">
      <section className="about-page-intro" aria-labelledby="about-page-title">
        <Container className="about-page-intro-grid">
          <div className="about-page-intro-copy">
            <p className="about-page-eyebrow"><span /> COMPANY PROFILE</p>
            <h1 id="about-page-title">ABOUT TRIMAX AUTO PARTS</h1>
            <p>{aboutUsContent.introduction}</p>
            <SecondaryButton href="/#contact">Contact Us <span aria-hidden="true">↗</span></SecondaryButton>
          </div>
          <figure className="about-page-image">
            <img
              src={aboutImage}
              alt="Three-wheeler spare parts, including engine components, electrical parts, and shock absorbers."
              loading="lazy"
            />
          </figure>
        </Container>
      </section>

      <section className="about-who-section" aria-labelledby="who-we-are-title">
        <Container className="about-who-layout">
          <p className="about-page-eyebrow">01 <span>/</span> OUR COMPANY</p>
          <div>
            <SectionHeading level={2} titleId="who-we-are-title" title="WHO WE ARE" />
            <p className="about-section-copy">{aboutUsContent.whoWeAre}</p>
          </div>
          <span className="about-monogram" aria-hidden="true">TA</span>
        </Container>
      </section>

      <section className="about-purpose-section" aria-label="Our mission and vision">
        <Container className="about-purpose-grid">
          <article className="about-purpose-card">
            <p className="about-page-eyebrow">02 <span>/</span> OUR MISSION</p>
            <SectionHeading title="OUR MISSION" />
            <p>{aboutUsContent.mission}</p>
          </article>
          <article className="about-purpose-card">
            <p className="about-page-eyebrow">03 <span>/</span> OUR VISION</p>
            <SectionHeading title="OUR VISION" />
            <p>{aboutUsContent.vision}</p>
          </article>
        </Container>
      </section>

      <WhyChooseUsValues />

      <LeadershipSection showAboutLink={false} />

      <section className="about-contact-section" aria-labelledby="about-contact-title">
        <Container className="about-contact-inner">
          <div>
            <p className="about-page-eyebrow"><span /> GET IN TOUCH</p>
            <h2 id="about-contact-title">Have a question for TriMax Auto Parts?</h2>
            <p>Contact us with your wholesale enquiry about three-wheeler spare parts.</p>
          </div>
          <SecondaryButton href="/#contact">Contact Us <span aria-hidden="true">↗</span></SecondaryButton>
        </Container>
      </section>
    </div>
  )
}

export default AboutUsPage